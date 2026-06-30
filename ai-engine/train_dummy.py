"""
train_dummy.py
Bootstrap a synthetic training model so the AI engine can start immediately
without needing a real labelled dataset.
Run once: python train_dummy.py
"""
import numpy as np
from ml_pipeline import pipeline, N_FEATURES

def create_dummy_data(n_samples: int = 800):
    np.random.seed(42)

    # --- Clean modules: low complexity, small size ---
    n_clean = n_samples // 2
    X_clean = np.column_stack([
        np.random.uniform(5, 60, n_clean),      # loc
        np.random.uniform(1, 5, n_clean),        # v(g)
        np.random.uniform(1, 4, n_clean),        # ev(g)
        np.random.uniform(1, 4, n_clean),        # iv(g)
        np.random.uniform(10, 80, n_clean),      # n
        np.random.uniform(50, 300, n_clean),     # v
        np.random.uniform(0.3, 1.0, n_clean),   # l
        np.random.uniform(1, 4, n_clean),        # d
        np.random.uniform(10, 60, n_clean),      # i
        np.random.uniform(100, 2000, n_clean),   # e
        np.random.uniform(0.0, 0.03, n_clean),  # b
        np.random.uniform(5, 100, n_clean),      # t
        np.random.uniform(3, 40, n_clean),       # lOCode
        np.random.uniform(0, 10, n_clean),       # lOComment
        np.random.uniform(0, 10, n_clean),       # lOBlank
        np.random.uniform(0, 5, n_clean),        # locCodeAndComment
        np.random.uniform(3, 15, n_clean),       # uniq_Op
        np.random.uniform(3, 15, n_clean),       # uniq_Opnd
        np.random.uniform(5, 30, n_clean),       # total_Op
        np.random.uniform(5, 30, n_clean),       # total_Opnd
        np.random.uniform(1, 8, n_clean),        # branchCount
    ])
    y_clean = np.zeros(n_clean, dtype=int)

    # --- Defective modules: high complexity, large size ---
    n_defect = n_samples - n_clean
    X_defect = np.column_stack([
        np.random.uniform(80, 500, n_defect),    # loc
        np.random.uniform(8, 30, n_defect),      # v(g)
        np.random.uniform(6, 25, n_defect),      # ev(g)
        np.random.uniform(6, 25, n_defect),      # iv(g)
        np.random.uniform(100, 600, n_defect),   # n
        np.random.uniform(500, 3000, n_defect),  # v
        np.random.uniform(0.05, 0.3, n_defect),  # l
        np.random.uniform(5, 20, n_defect),      # d
        np.random.uniform(60, 300, n_defect),    # i
        np.random.uniform(5000, 50000, n_defect),# e
        np.random.uniform(0.05, 0.2, n_defect),  # b
        np.random.uniform(200, 2500, n_defect),  # t
        np.random.uniform(50, 300, n_defect),    # lOCode
        np.random.uniform(5, 40, n_defect),      # lOComment
        np.random.uniform(5, 40, n_defect),      # lOBlank
        np.random.uniform(3, 20, n_defect),      # locCodeAndComment
        np.random.uniform(15, 50, n_defect),     # uniq_Op
        np.random.uniform(15, 50, n_defect),     # uniq_Opnd
        np.random.uniform(40, 200, n_defect),    # total_Op
        np.random.uniform(40, 200, n_defect),    # total_Opnd
        np.random.uniform(10, 50, n_defect),     # branchCount
    ])
    y_defect = np.ones(n_defect, dtype=int)

    X = np.vstack([X_clean, X_defect])
    y = np.concatenate([y_clean, y_defect])

    # Shuffle
    idx = np.random.permutation(len(y))
    return X[idx], y[idx]


if __name__ == "__main__":
    print("[train_dummy] Generating synthetic training data...")
    X, y = create_dummy_data(n_samples=800)
    print(f"[train_dummy] Training on {len(X)} samples ({int(y.sum())} defective, {int((y==0).sum())} clean)...")
    pipeline.train(X, y)
    print("[train_dummy] Done! Model files saved to ai-engine/models/")
    print("[train_dummy] You can now start the server: uvicorn main:app --reload --port 8000")
