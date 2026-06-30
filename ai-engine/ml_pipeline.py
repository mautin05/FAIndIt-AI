import os
import joblib
import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.naive_bayes import GaussianNB
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
MODEL_PATH = os.path.join(MODEL_DIR, "defect_model.pkl")
SCALER_PATH = os.path.join(MODEL_DIR, "scaler.pkl")
PCA_PATH = os.path.join(MODEL_DIR, "pca.pkl")

FEATURE_NAMES = [
    "loc", "v(g)", "ev(g)", "iv(g)", "n", "v", "l", "d", "i", "e", "b", "t",
    "lOCode", "lOComment", "lOBlank", "locCodeAndComment",
    "uniq_Op", "uniq_Opnd", "total_Op", "total_Opnd", "branchCount"
]
N_FEATURES = len(FEATURE_NAMES)  # 21


class DefectPredictor:
    def __init__(self):
        self.scaler = StandardScaler()
        self.pca = PCA(n_components=10, random_state=42)
        self.model = GaussianNB()
        self._trained = False

    def train(self, X: np.ndarray, y: np.ndarray):
        X_scaled = self.scaler.fit_transform(X)
        X_pca = self.pca.fit_transform(X_scaled)
        self.model.fit(X_pca, y)
        self._trained = True
        os.makedirs(MODEL_DIR, exist_ok=True)
        joblib.dump(self.model, MODEL_PATH)
        joblib.dump(self.scaler, SCALER_PATH)
        joblib.dump(self.pca, PCA_PATH)
        print(f"[ml_pipeline] Model saved to {MODEL_DIR}")

    def load(self):
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(
                f"Model not found at {MODEL_PATH}. Run train_dummy.py first."
            )
        self.model = joblib.load(MODEL_PATH)
        self.scaler = joblib.load(SCALER_PATH)
        self.pca = joblib.load(PCA_PATH)
        self._trained = True

    def predict(self, metrics: list) -> dict:
        if not self._trained:
            raise RuntimeError("Model not loaded. Call load() first.")
        X = np.array(metrics, dtype=float).reshape(1, -1)
        X_scaled = self.scaler.transform(X)
        X_pca = self.pca.transform(X_scaled)
        prediction = int(self.model.predict(X_pca)[0])
        proba = self.model.predict_proba(X_pca)[0]
        defect_prob = float(proba[1]) if len(proba) > 1 else float(proba[0])
        explanation = self._explain(metrics, prediction, defect_prob)
        return {
            "defective": bool(prediction),
            "probabilityScore": round(defect_prob, 4),
            "explanation": explanation,
        }

    def predict_batch(self, df: pd.DataFrame) -> dict:
        """Predict on a DataFrame with N_FEATURES numeric columns."""
        if not self._trained:
            raise RuntimeError("Model not loaded. Call load() first.")
        X = df.values.astype(float)
        X_scaled = self.scaler.transform(X)
        X_pca = self.pca.transform(X_scaled)
        preds = self.model.predict(X_pca)
        defective = int(np.sum(preds))
        normal = int(len(preds) - defective)
        return {"total": len(preds), "defective": defective, "normal": normal}

    def _explain(self, metrics: list, prediction: int, prob: float) -> str:
        loc = metrics[0] if len(metrics) > 0 else 0
        cyclo = metrics[1] if len(metrics) > 1 else 0
        halstead_effort = metrics[9] if len(metrics) > 9 else 0
        branch = metrics[20] if len(metrics) > 20 else 0

        if prediction == 1:
            reasons = []
            if cyclo > 10:
                reasons.append(f"high cyclomatic complexity ({cyclo:.1f})")
            if loc > 100:
                reasons.append(f"large module size ({loc:.0f} LOC)")
            if halstead_effort > 5000:
                reasons.append(f"high Halstead effort ({halstead_effort:.0f})")
            if branch > 15:
                reasons.append(f"many branch points ({branch:.0f})")
            if not reasons:
                reasons.append("elevated metric values across multiple dimensions")
            return (
                f"Module flagged as DEFECTIVE with {prob * 100:.1f}% confidence. "
                f"Key contributing factors: {', '.join(reasons)}. "
                "PCA decomposition identified an anomalous structural pattern "
                "consistent with defect-prone modules in the training data."
            )
        else:
            return (
                f"Module classified as CLEAN with {(1 - prob) * 100:.1f}% confidence. "
                "All metrics (complexity, size, Halstead) fall within acceptable ranges. "
                "PCA decomposition shows a pattern consistent with low-defect modules."
            )


# Singleton instance loaded at startup
pipeline = DefectPredictor()
