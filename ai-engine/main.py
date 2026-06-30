"""
main.py — FAIndIt AI Engine (FastAPI)
Endpoints:
  GET  /health            - health check
  POST /predict/          - single module prediction from 21 metrics
  POST /predict-csv/      - bulk prediction from uploaded .csv or .arff file
  POST /extract-metrics/  - extract 21 metrics from a source code file
  POST /scan-project/     - scan a real project ZIP (Java, C++, JS, Python, etc.)
                            and get per-file defect analysis with full report
"""
import io
import os
import zipfile
import tempfile
import shutil

import numpy as np
import pandas as pd
import uvicorn
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from ml_pipeline import pipeline, FEATURE_NAMES, N_FEATURES

# ---------------------------------------------------------------------------
# Supported languages & file extensions
# ---------------------------------------------------------------------------
SUPPORTED_EXTENSIONS = {
    ".py": "Python",
    ".java": "Java",
    ".c": "C",
    ".cpp": "C++",
    ".cc": "C++",
    ".cxx": "C++",
    ".h": "C/C++ Header",
    ".hpp": "C++ Header",
    ".js": "JavaScript",
    ".jsx": "React/JSX",
    ".ts": "TypeScript",
    ".tsx": "React/TSX",
    ".cs": "C#",
    ".go": "Go",
    ".rb": "Ruby",
    ".php": "PHP",
    ".swift": "Swift",
    ".kt": "Kotlin",
    ".rs": "Rust",
    ".scala": "Scala",
    ".vue": "Vue",
}

IGNORE_DIRS = {
    "node_modules", ".git", "__pycache__", "venv", ".venv", "env",
    "dist", "build", "target", ".gradle", ".idea", ".vscode",
    "vendor", "coverage", ".nyc_output", "out",
}

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------
app = FastAPI(
    title="FAIndIt AI Engine",
    description="Microservice for Software Defect Prediction using PCA + Bayesian Network.",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model at startup (raises if train_dummy.py was never run)
@app.on_event("startup")
def load_model():
    try:
        pipeline.load()
        print("[main] Model loaded successfully.")
    except FileNotFoundError as e:
        print(f"[main] WARNING: {e}")
        print("[main] Run 'python train_dummy.py' to generate a model before using predict endpoints.")


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class PredictionRequest(BaseModel):
    metrics: List[float]
    featureNames: Optional[List[str]] = None


class PredictionResponse(BaseModel):
    defective: bool
    probabilityScore: float
    explanation: str


class BulkPredictionResponse(BaseModel):
    total: int
    defective: int
    normal: int


class MetricsResponse(BaseModel):
    metrics: List[float]
    featureNames: List[str]


class FileAnalysisResult(BaseModel):
    filePath: str
    language: str
    loc: int
    functions: int
    avgComplexity: float
    maxComplexity: float
    defective: bool
    probabilityScore: float
    riskLevel: str
    issues: List[str]
    functionDetails: List[Dict[str, Any]]


class ProjectScanResponse(BaseModel):
    projectName: str
    totalFiles: int
    scannedFiles: int
    skippedFiles: int
    totalLoc: int
    totalFunctions: int
    defectiveFiles: int
    cleanFiles: int
    criticalCount: int
    highCount: int
    mediumCount: int
    lowCount: int
    overallRiskScore: float
    languageBreakdown: Dict[str, int]
    files: List[FileAnalysisResult]
    summary: str


# ---------------------------------------------------------------------------
# Helper: extract metrics using lizard (multi-language)
# ---------------------------------------------------------------------------
def extract_metrics_lizard(file_path: str, code: str, language: str) -> dict:
    """Use lizard to extract CC and function-level metrics from any language."""
    try:
        import lizard
        analysis = lizard.analyze_file.analyze_source_code(file_path, code)
        functions = analysis.function_list

        if functions:
            complexities = [fn.cyclomatic_complexity for fn in functions]
            avg_cc = sum(complexities) / len(complexities)
            max_cc = max(complexities)
        else:
            avg_cc = 1.0
            max_cc = 1.0

        # Build function-level details
        fn_details = []
        for fn in functions:
            fn_details.append({
                "name": fn.name,
                "complexity": fn.cyclomatic_complexity,
                "loc": fn.length,
                "parameters": fn.parameter_count,
                "startLine": fn.start_line,
            })

        return {
            "loc": analysis.nloc or 0,
            "functions": len(functions),
            "avg_cc": round(avg_cc, 2),
            "max_cc": round(max_cc, 2),
            "fn_details": fn_details,
        }
    except Exception as e:
        return {"loc": 0, "functions": 0, "avg_cc": 1.0, "max_cc": 1.0, "fn_details": []}


def extract_metrics_radon(code: str) -> dict:
    """Use radon for Python-specific deeper Halstead + raw metrics."""
    try:
        from radon.raw import analyze
        from radon.metrics import h_visit

        raw = analyze(code)

        try:
            h = h_visit(code)
            if h:
                h = h[0]
                h_volume = float(h.volume)
                h_difficulty = float(h.difficulty)
                h_effort = float(h.effort)
                h_bugs = float(h.bugs)
            else:
                h_volume = h_difficulty = h_effort = h_bugs = 0.0
        except Exception:
            h_volume = h_difficulty = h_effort = h_bugs = 0.0

        return {
            "loc": raw.loc,
            "lloc": raw.lloc,
            "comments": raw.comments,
            "blank": raw.blank,
            "h_volume": h_volume,
            "h_difficulty": h_difficulty,
            "h_effort": h_effort,
            "h_bugs": h_bugs,
        }
    except Exception:
        return {"loc": 0, "lloc": 0, "comments": 0, "blank": 0,
                "h_volume": 0.0, "h_difficulty": 0.0, "h_effort": 0.0, "h_bugs": 0.0}


def build_prediction_metrics(lizard_data: dict, radon_data: dict, language: str) -> List[float]:
    """Assemble the 21-feature vector from extracted metrics."""
    loc = lizard_data.get("loc", 0) or radon_data.get("loc", 0)
    avg_cc = lizard_data.get("avg_cc", 1.0)

    # Approximate Halstead from radon (Python) or from lizard (other languages)
    h_volume = radon_data.get("h_volume", loc * avg_cc * 0.5)
    h_difficulty = radon_data.get("h_difficulty", avg_cc * 0.8)
    h_effort = radon_data.get("h_effort", h_volume * h_difficulty)
    h_bugs = radon_data.get("h_bugs", h_volume / 3000.0)

    lloc = radon_data.get("lloc", int(loc * 0.85))
    comments = radon_data.get("comments", 0)
    blank = radon_data.get("blank", 0)
    h_length = max(loc * 2, 1)

    metrics = [
        float(loc),              # loc
        float(avg_cc),           # v(g)
        float(avg_cc * 0.8),     # ev(g)
        float(avg_cc * 0.6),     # iv(g)
        float(h_length),         # n
        float(h_volume),         # v
        float(1.0 / max(h_difficulty, 1.0)),  # l
        float(h_difficulty),     # d
        float(h_volume / max(h_difficulty, 1.0)),  # i
        float(h_effort),         # e
        float(h_bugs),           # b
        float(h_effort / 3600.0 if h_effort > 0 else 0),  # t (hours)
        float(lloc),             # lOCode
        float(comments),         # lOComment
        float(blank),            # lOBlank
        0.0,                     # locCodeAndComment
        0.0,                     # uniq_Op
        0.0,                     # uniq_Opnd
        0.0,                     # total_Op
        0.0,                     # total_Opnd
        float(avg_cc * lizard_data.get("functions", 1)),  # branchCount approx
    ]
    return metrics


def determine_risk_level(prob: float, avg_cc: float, loc: int) -> str:
    """Classify risk level based on probability + structural metrics."""
    if prob >= 0.75 or avg_cc > 20 or loc > 500:
        return "CRITICAL"
    elif prob >= 0.55 or avg_cc > 12 or loc > 250:
        return "HIGH"
    elif prob >= 0.35 or avg_cc > 7 or loc > 100:
        return "MEDIUM"
    else:
        return "LOW"


def find_issues(lizard_data: dict, radon_data: dict, prob: float) -> List[str]:
    """Generate human-readable issue descriptions."""
    issues = []
    avg_cc = lizard_data.get("avg_cc", 1.0)
    max_cc = lizard_data.get("max_cc", 1.0)
    loc = lizard_data.get("loc", 0)
    fn_count = lizard_data.get("functions", 0)
    h_effort = radon_data.get("h_effort", 0)
    h_bugs = radon_data.get("h_bugs", 0)
    comments = radon_data.get("comments", 0)

    if avg_cc > 20:
        issues.append(f"Extremely high cyclomatic complexity (avg {avg_cc:.1f}) — major refactoring needed")
    elif avg_cc > 12:
        issues.append(f"High cyclomatic complexity (avg {avg_cc:.1f}) — consider breaking into smaller functions")
    elif avg_cc > 7:
        issues.append(f"Moderate complexity (avg {avg_cc:.1f}) — monitor and simplify branches")

    if max_cc > 25:
        issues.append(f"Most complex function has CC={max_cc:.0f} — this function is untestable at this level")

    if loc > 500:
        issues.append(f"Very large file ({loc} LOC) — likely violates single-responsibility principle")
    elif loc > 250:
        issues.append(f"Large file ({loc} LOC) — consider modularizing")

    if h_effort > 50000:
        issues.append(f"Extremely high Halstead effort ({h_effort:.0f}) — code is hard to comprehend")
    elif h_effort > 10000:
        issues.append(f"High Halstead effort ({h_effort:.0f}) — code comprehension is costly")

    if h_bugs > 2.0:
        issues.append(f"High estimated bug density ({h_bugs:.2f} bugs) per Halstead model")

    if fn_count > 0 and loc > 0:
        avg_fn_size = loc / fn_count
        if avg_fn_size > 50:
            issues.append(f"Functions are too long on average ({avg_fn_size:.0f} LOC/fn) — split them up")

    if loc > 50 and comments == 0:
        issues.append("No comments/documentation detected — poor maintainability")
    elif loc > 0 and comments / max(loc, 1) < 0.05:
        issues.append("Very low comment density — code is hard to maintain")

    if not issues and prob > 0.3:
        issues.append("Elevated defect probability across multiple dimensions — review carefully")

    return issues


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": pipeline._trained}


@app.post("/predict/", response_model=PredictionResponse)
def predict(request: PredictionRequest):
    if not pipeline._trained:
        raise HTTPException(
            status_code=503,
            detail="Model not loaded. Run train_dummy.py and restart the server.",
        )
    if len(request.metrics) != N_FEATURES:
        raise HTTPException(
            status_code=422,
            detail=f"Expected {N_FEATURES} metrics, got {len(request.metrics)}.",
        )
    result = pipeline.predict(request.metrics)
    return PredictionResponse(**result)


@app.post("/predict-csv/", response_model=BulkPredictionResponse)
async def predict_csv(file: UploadFile = File(...)):
    """Accept a .csv or .arff file and return defect counts for every row."""
    if not pipeline._trained:
        raise HTTPException(status_code=503, detail="Model not loaded.")
    try:
        content = await file.read()
        filename = (file.filename or "").lower()

        if filename.endswith(".arff"):
            from scipy.io import arff
            data, _ = arff.loadarff(io.StringIO(content.decode("utf-8")))
            df = pd.DataFrame(data)
        else:
            df = pd.read_csv(io.BytesIO(content))

        # Drop non-numeric and label columns
        df = df.select_dtypes(include=[np.number])
        for col in ["defects", "label", "class"]:
            if col in df.columns:
                df = df.drop(columns=[col])

        df = df.iloc[:, :N_FEATURES]
        if df.shape[1] < N_FEATURES:
            raise HTTPException(
                status_code=422,
                detail=f"CSV must have at least {N_FEATURES} numeric columns, found {df.shape[1]}.",
            )

        result = pipeline.predict_batch(df)
        return BulkPredictionResponse(**result)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process file: {str(e)}")


@app.post("/extract-metrics/", response_model=MetricsResponse)
async def extract_metrics(file: UploadFile = File(...)):
    """Extract 21 software metrics from a source code file using radon."""
    try:
        content = await file.read()
        code = content.decode("utf-8", errors="ignore")

        from radon.raw import analyze
        from radon.complexity import cc_visit
        from radon.metrics import h_visit

        raw = analyze(code)

        try:
            cc_results = cc_visit(code)
            avg_cc = (
                sum(r.complexity for r in cc_results) / len(cc_results)
                if cc_results else 1.0
            )
        except Exception:
            avg_cc = 1.0

        try:
            h = h_visit(code)
            if h:
                h = h[0]
                h_length = float(h.length)
                h_volume = float(h.volume)
                h_level = float(h.level) if hasattr(h, "level") else (
                    1.0 / float(h.difficulty) if float(h.difficulty) > 0 else 1.0
                )
                h_difficulty = float(h.difficulty)
                h_effort = float(h.effort)
                h_time = float(h.time)
                h_bugs = float(h.bugs)
            else:
                h_length = h_volume = h_level = h_difficulty = h_effort = h_time = h_bugs = 0.0
        except Exception:
            h_length = h_volume = h_level = h_difficulty = h_effort = h_time = h_bugs = 0.0

        metrics = [
            float(raw.loc),
            round(avg_cc, 2),
            round(avg_cc * 0.8, 2),
            round(avg_cc * 0.6, 2),
            h_length,
            h_volume,
            h_level,
            h_difficulty,
            h_volume / max(h_difficulty, 1),
            h_effort,
            h_bugs,
            h_time,
            float(raw.lloc),
            float(raw.comments),
            float(raw.blank),
            float(raw.multi),
            0.0,
            0.0,
            0.0,
            0.0,
            float(raw.lloc),
        ]

        return MetricsResponse(metrics=metrics, featureNames=FEATURE_NAMES)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Metric extraction failed: {str(e)}")


@app.post("/scan-project/", response_model=ProjectScanResponse)
async def scan_project(file: UploadFile = File(...)):
    """
    Accept a .zip file of a real project (Java, C++, React, Python, etc.)
    Walk all source files, extract metrics per file, run defect prediction,
    and return a comprehensive project-wide defect analysis report.
    """
    if not pipeline._trained:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    filename = (file.filename or "project.zip").replace(".zip", "")
    content = await file.read()

    if not zipfile.is_zipfile(io.BytesIO(content)):
        raise HTTPException(status_code=422, detail="Uploaded file is not a valid ZIP archive.")

    tmp_dir = tempfile.mkdtemp()
    try:
        # Extract ZIP
        with zipfile.ZipFile(io.BytesIO(content), "r") as zf:
            zf.extractall(tmp_dir)

        file_results: List[FileAnalysisResult] = []
        language_breakdown: Dict[str, int] = {}
        total_loc = 0
        total_functions = 0
        skipped = 0

        # Walk all files
        for root, dirs, files in os.walk(tmp_dir):
            # Prune ignored directories
            dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]

            for fname in files:
                ext = os.path.splitext(fname)[1].lower()
                if ext not in SUPPORTED_EXTENSIONS:
                    skipped += 1
                    continue

                full_path = os.path.join(root, fname)
                relative_path = os.path.relpath(full_path, tmp_dir).replace("\\", "/")
                language = SUPPORTED_EXTENSIONS[ext]

                try:
                    with open(full_path, "r", encoding="utf-8", errors="ignore") as f:
                        code = f.read()
                except Exception:
                    skipped += 1
                    continue

                if len(code.strip()) < 10:
                    skipped += 1
                    continue

                # Extract metrics
                lizard_data = extract_metrics_lizard(relative_path, code, language)
                radon_data = extract_metrics_radon(code) if ext == ".py" else {
                    "loc": lizard_data["loc"], "lloc": int(lizard_data["loc"] * 0.85),
                    "comments": 0, "blank": 0,
                    "h_volume": 0.0, "h_difficulty": 0.0,
                    "h_effort": lizard_data["avg_cc"] * lizard_data["loc"] * 10,
                    "h_bugs": lizard_data["avg_cc"] * lizard_data["loc"] / 3000.0,
                }

                metrics_vec = build_prediction_metrics(lizard_data, radon_data, language)

                # Run prediction
                try:
                    pred = pipeline.predict(metrics_vec)
                    defective = pred["defective"]
                    prob = pred["probabilityScore"]
                except Exception:
                    defective = False
                    prob = 0.0

                avg_cc = lizard_data.get("avg_cc", 1.0)
                loc = lizard_data.get("loc", 0)
                risk_level = determine_risk_level(prob, avg_cc, loc)
                issues = find_issues(lizard_data, radon_data, prob)

                # Limit function details to top 10 most complex
                fn_details = sorted(
                    lizard_data.get("fn_details", []),
                    key=lambda x: x.get("complexity", 0),
                    reverse=True
                )[:10]

                file_results.append(FileAnalysisResult(
                    filePath=relative_path,
                    language=language,
                    loc=loc,
                    functions=lizard_data.get("functions", 0),
                    avgComplexity=avg_cc,
                    maxComplexity=lizard_data.get("max_cc", avg_cc),
                    defective=defective,
                    probabilityScore=round(prob, 4),
                    riskLevel=risk_level,
                    issues=issues,
                    functionDetails=fn_details,
                ))

                # Aggregate
                language_breakdown[language] = language_breakdown.get(language, 0) + 1
                total_loc += loc
                total_functions += lizard_data.get("functions", 0)

        total_files = len(file_results)
        defective_files = sum(1 for f in file_results if f.defective)
        clean_files = total_files - defective_files
        critical = sum(1 for f in file_results if f.riskLevel == "CRITICAL")
        high = sum(1 for f in file_results if f.riskLevel == "HIGH")
        medium = sum(1 for f in file_results if f.riskLevel == "MEDIUM")
        low = sum(1 for f in file_results if f.riskLevel == "LOW")

        overall_risk = (
            round(sum(f.probabilityScore for f in file_results) / max(total_files, 1), 4)
            if file_results else 0.0
        )

        # Sort files: critical first, then by probability desc
        risk_order = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}
        file_results.sort(key=lambda x: (risk_order.get(x.riskLevel, 4), -x.probabilityScore))

        # Generate summary
        if total_files == 0:
            summary = "No supported source files found in the uploaded project."
        elif defective_files == 0:
            summary = (
                f"✅ Project looks healthy! All {total_files} scanned files are classified as clean. "
                f"Total {total_loc} LOC across {total_functions} functions analysed."
            )
        else:
            pct = round(defective_files / total_files * 100, 1)
            summary = (
                f"⚠️ {defective_files} of {total_files} files ({pct}%) flagged as potentially defective. "
                f"{critical} critical, {high} high-risk files require immediate attention. "
                f"Analysed {total_loc:,} LOC across {total_functions:,} functions in "
                f"{len(language_breakdown)} language(s)."
            )

        return ProjectScanResponse(
            projectName=filename,
            totalFiles=total_files + skipped,
            scannedFiles=total_files,
            skippedFiles=skipped,
            totalLoc=total_loc,
            totalFunctions=total_functions,
            defectiveFiles=defective_files,
            cleanFiles=clean_files,
            criticalCount=critical,
            highCount=high,
            mediumCount=medium,
            lowCount=low,
            overallRiskScore=overall_risk,
            languageBreakdown=language_breakdown,
            files=file_results,
            summary=summary,
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Project scan failed: {str(e)}")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


# ---------------------------------------------------------------------------
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
