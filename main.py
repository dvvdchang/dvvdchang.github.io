"""
PCE-Net: Physics-informed Coupled Ensemble Network
====================================================
混凝土抗压强度预测 - 基于物理信息耦合集成网络的机器学习方法

Author:  [Your Name]
Course: 高级机器学习理论, 2026
"""

import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.ticker as mticker
import seaborn as sns
from sklearn.model_selection import KFold, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.svm import SVR
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import xgboost as xgb
import lightgbm as lgb
from catboost import CatBoostRegressor
import optuna
import shap
import warnings
import os
import sys

warnings.filterwarnings('ignore')
optuna.logging.set_verbosity(optuna.logging.WARNING)

# ============================================================
# Configuration
# ============================================================
RANDOM_STATE = 42
N_FOLDS = 10
N_TRIALS_BO = 30  # Optuna trials per model (reduced for speed on consumer hardware)
OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'output')
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Matplotlib global settings
plt.rcParams.update({
    'font.size': 12,
    'axes.titlesize': 14,
    'axes.labelsize': 12,
    'figure.dpi': 150,
    'savefig.dpi': 150,
    'savefig.bbox': 'tight',
})

# ============================================================
# Feature names
# ============================================================
RAW_FEATURES = ['Cement', 'BlastFurnaceSlag', 'FlyAsh', 'Water',
                'Superplasticizer', 'CoarseAggregate', 'FineAggregate', 'Age']

# ============================================================
# Section 1: Data Loading & Physics Feature Enhancement Layer (PFEL)
# ============================================================

def load_concrete_data():
    """
    Load the UCI Concrete Compressive Strength dataset.
    Downloads from UCI ML Repository if not cached locally.
    """
    cache_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'concrete_data.csv')

    if not os.path.exists(cache_path):
        raise FileNotFoundError(
            f"Dataset not found at {cache_path}. "
            f"Please download concrete_data.csv to the project directory."
        )

    print(f"[INFO] Loading dataset: {cache_path}")
    df = pd.read_csv(cache_path)

    # Standardize column names from various CSV formats
    # Drop unnamed columns first
    df = df.loc[:, ~df.columns.str.contains('^Unnamed')]

    new_cols = []
    for col in df.columns:
        col_clean = col.strip().strip('"').strip("'")
        cl = col_clean.lower()
        if 'cement' in cl:
            new_cols.append('Cement')
        elif 'blast' in cl and 'slag' in cl:
            new_cols.append('BlastFurnaceSlag')
        elif 'fly' in cl and 'ash' in cl:
            new_cols.append('FlyAsh')
        elif 'water' in cl and 'component' in cl:
            new_cols.append('Water')
        elif 'superplasticizer' in cl:
            new_cols.append('Superplasticizer')
        elif 'coarse' in cl and 'agg' in cl:
            new_cols.append('CoarseAggregate')
        elif 'fine' in cl and 'agg' in cl:
            new_cols.append('FineAggregate')
        elif 'age' in cl and 'day' in cl:
            new_cols.append('Age')
        elif 'strength' in cl or 'compressive' in cl:
            new_cols.append('ConcreteCompressiveStrength')
        else:
            new_cols.append(col_clean)

    df.columns = new_cols
    print(f"[INFO] Columns: {list(df.columns)}")

    X = df[RAW_FEATURES].copy()
    y = df['ConcreteCompressiveStrength'].values
    print(f"[INFO] Dataset loaded: {X.shape[0]} samples, {X.shape[1]} raw features")
    return X, y, RAW_FEATURES


def physics_feature_enhancement(X):
    """
    PFEL: Physics Feature Enhancement Layer
    ========================================
    Construct coupling features based on civil engineering domain knowledge:
    - Water-to-Binder ratio (w/b):  water / (cement + slag + flyash)
    - Binder-to-Aggregate ratio (b/a)
    - Total aggregate volume ratio
    - Superplasticizer-to-Binder ratio
    - Log-Age: strength develops logarithmically with age
    - Fine-to-Total-Aggregate ratio
    - Water-to-Fine ratio (workability indicator)
    """
    X_new = X.copy()

    # 1. Total binder (胶凝材料总量)
    X_new['TotalBinder'] = (X['Cement'] + X['BlastFurnaceSlag'] + X['FlyAsh'])

    # 2. Water-to-Binder ratio (水胶比) — most important physics parameter
    X_new['WaterBinderRatio'] = X['Water'] / (X_new['TotalBinder'] + 1e-8)

    # 3. Binder-to-Aggregate ratio (胶骨比)
    total_agg = X['CoarseAggregate'] + X['FineAggregate']
    X_new['BinderAggRatio'] = X_new['TotalBinder'] / (total_agg + 1e-8)

    # 4. Superplasticizer-to-Binder ratio (减水剂掺量比)
    X_new['SPBinderRatio'] = X['Superplasticizer'] / (X_new['TotalBinder'] + 1e-8)

    # 5. Log-Age: concrete strength ~ log(age)
    X_new['LogAge'] = np.log1p(X['Age'])

    # 6. Fine-to-Total-Aggregate ratio (细骨料占比)
    X_new['FineAggRatio'] = X['FineAggregate'] / (total_agg + 1e-8)

    # 7. Water-to-Fine ratio
    X_new['WaterFineRatio'] = X['Water'] / (X['FineAggregate'] + 1e-8)

    # 8. Cement-to-Binder ratio (水泥占胶凝材料比)
    X_new['CementBinderRatio'] = X['Cement'] / (X_new['TotalBinder'] + 1e-8)

    enhanced_features = list(X_new.columns)
    print(f"[PFEL] Enhanced {len(RAW_FEATURES)} raw features -> {len(enhanced_features)} features "
          f"(added {len(enhanced_features) - len(RAW_FEATURES)} physics coupling features)")

    return X_new, enhanced_features


def data_exploration(X_raw, y, save_dir=OUTPUT_DIR):
    """Generate data exploration plots."""
    fig, axes = plt.subplots(2, 4, figsize=(16, 8))
    axes = axes.flatten()
    for i, feat in enumerate(RAW_FEATURES):
        axes[i].scatter(X_raw[feat], y, alpha=0.5, s=8, c='steelblue')
        axes[i].set_xlabel(feat, fontsize=9)
        axes[i].set_ylabel('Strength (MPa)', fontsize=9)
        axes[i].set_title(feat, fontsize=10)
    plt.suptitle('Feature vs. Concrete Compressive Strength', fontsize=14, y=1.01)
    plt.tight_layout()
    fig.savefig(os.path.join(save_dir, 'fig_data_exploration.png'), dpi=150)
    plt.close()
    print(f"[PLOT] Saved: fig_data_exploration.png")


def correlation_analysis(X, y, save_dir=OUTPUT_DIR):
    """Generate correlation heatmap."""
    df_corr = X.copy()
    df_corr['Strength'] = y

    fig, ax = plt.subplots(figsize=(14, 10))
    corr = df_corr.corr()
    mask = np.triu(np.ones_like(corr, dtype=bool), k=1)
    sns.heatmap(corr, mask=mask, annot=True, fmt='.2f', cmap='RdBu_r',
                center=0, square=True, linewidths=0.5,
                annot_kws={'size': 7}, ax=ax)
    ax.set_title('Feature Correlation Matrix (with Physics-Enhanced Features)', fontsize=14)
    plt.tight_layout()
    fig.savefig(os.path.join(save_dir, 'fig_correlation.png'), dpi=150)
    plt.close()
    print(f"[PLOT] Saved: fig_correlation.png")


# ============================================================
# Section 2: Bayesian Optimization Layer (BO) via Optuna
# ============================================================

class BayesianOptimizer:
    """
    BO Layer: Uses Optuna's Tree-structured Parzen Estimator (TPE)
    to automatically search for optimal hyperparameters.
    Replaces traditional GridSearch for efficiency.
    """

    def __init__(self, n_trials=N_TRIALS_BO, n_folds=N_FOLDS, random_state=RANDOM_STATE):
        self.n_trials = n_trials
        self.n_folds = n_folds
        self.random_state = random_state
        self.best_params_ = {}
        self.study_results_ = {}

    def _cv_score(self, model, X, y):
        kf = KFold(n_splits=self.n_folds, shuffle=True, random_state=self.random_state)
        scores = []
        for train_idx, val_idx in kf.split(X):
            X_tr, X_val = X.iloc[train_idx], X.iloc[val_idx]
            y_tr, y_val = y[train_idx], y[val_idx]
            model.fit(X_tr, y_tr)
            y_pred = model.predict(X_val)
            scores.append(np.sqrt(mean_squared_error(y_val, y_pred)))
        return np.mean(scores)

    def optimize_xgboost(self, X, y):
        def objective(trial):
            params = {
                'n_estimators': trial.suggest_int('n_estimators', 100, 800),
                'max_depth': trial.suggest_int('max_depth', 3, 12),
                'learning_rate': trial.suggest_float('learning_rate', 0.01, 0.3, log=True),
                'subsample': trial.suggest_float('subsample', 0.6, 1.0),
                'colsample_bytree': trial.suggest_float('colsample_bytree', 0.6, 1.0),
                'reg_alpha': trial.suggest_float('reg_alpha', 1e-4, 10.0, log=True),
                'reg_lambda': trial.suggest_float('reg_lambda', 1e-4, 10.0, log=True),
                'random_state': self.random_state,
                'verbosity': 0,
            }
            model = xgb.XGBRegressor(**params)
            return self._cv_score(model, X, y)

        study = optuna.create_study(direction='minimize', sampler=optuna.samplers.TPESampler(seed=self.random_state))
        study.optimize(objective, n_trials=self.n_trials, show_progress_bar=True)
        self.best_params_['xgboost'] = study.best_params
        return xgb.XGBRegressor(**study.best_params, random_state=self.random_state, verbosity=0)

    def optimize_lightgbm(self, X, y):
        def objective(trial):
            params = {
                'n_estimators': trial.suggest_int('n_estimators', 100, 800),
                'max_depth': trial.suggest_int('max_depth', 3, 12),
                'learning_rate': trial.suggest_float('learning_rate', 0.01, 0.3, log=True),
                'subsample': trial.suggest_float('subsample', 0.6, 1.0),
                'colsample_bytree': trial.suggest_float('colsample_bytree', 0.6, 1.0),
                'reg_alpha': trial.suggest_float('reg_alpha', 1e-4, 10.0, log=True),
                'reg_lambda': trial.suggest_float('reg_lambda', 1e-4, 10.0, log=True),
                'num_leaves': trial.suggest_int('num_leaves', 20, 150),
                'random_state': self.random_state,
                'verbosity': -1,
            }
            model = lgb.LGBMRegressor(**params)
            return self._cv_score(model, X, y)

        study = optuna.create_study(direction='minimize', sampler=optuna.samplers.TPESampler(seed=self.random_state))
        study.optimize(objective, n_trials=self.n_trials, show_progress_bar=True)
        self.best_params_['lightgbm'] = study.best_params
        return lgb.LGBMRegressor(**study.best_params, random_state=self.random_state, verbosity=-1)

    def optimize_catboost(self, X, y):
        def objective(trial):
            params = {
                'iterations': trial.suggest_int('iterations', 100, 800),
                'depth': trial.suggest_int('depth', 3, 10),
                'learning_rate': trial.suggest_float('learning_rate', 0.01, 0.3, log=True),
                'l2_leaf_reg': trial.suggest_float('l2_leaf_reg', 1e-4, 10.0, log=True),
                'random_strength': trial.suggest_float('random_strength', 0.1, 10.0),
                'random_seed': self.random_state,
                'verbose': 0,
            }
            model = CatBoostRegressor(**params)
            return self._cv_score(model, X, y)

        study = optuna.create_study(direction='minimize', sampler=optuna.samplers.TPESampler(seed=self.random_state))
        study.optimize(objective, n_trials=self.n_trials, show_progress_bar=True)
        self.best_params_['catboost'] = study.best_params
        return CatBoostRegressor(**study.best_params, random_seed=self.random_state, verbose=0)

    def optimize_rf(self, X, y):
        def objective(trial):
            params = {
                'n_estimators': trial.suggest_int('n_estimators', 100, 600),
                'max_depth': trial.suggest_int('max_depth', 5, 25),
                'min_samples_split': trial.suggest_int('min_samples_split', 2, 20),
                'min_samples_leaf': trial.suggest_int('min_samples_leaf', 1, 10),
                'random_state': self.random_state,
            }
            model = RandomForestRegressor(**params, n_jobs=-1)
            return self._cv_score(model, X, y)

        study = optuna.create_study(direction='minimize', sampler=optuna.samplers.TPESampler(seed=self.random_state))
        study.optimize(objective, n_trials=self.n_trials, show_progress_bar=True)
        self.best_params_['rf'] = study.best_params
        return RandomForestRegressor(**study.best_params, random_state=self.random_state, n_jobs=-1)


# ============================================================
# Section 3: Weighted Stacking Ensemble Layer (WSEL)
# ============================================================

class WeightedStackingEnsemble:
    """
    WSEL: Weighted Stacking Ensemble Layer
    =======================================
    Uses Ridge regression as meta-learner to combine predictions from
    multiple base learners. The meta-learner weights are trained on
    out-of-fold predictions to avoid overfitting.
    """

    def __init__(self, base_models, meta_learner=None, n_folds=N_FOLDS, random_state=RANDOM_STATE):
        self.base_models = base_models
        self.meta_learner = meta_learner if meta_learner else Ridge(alpha=1.0)
        self.n_folds = n_folds
        self.random_state = random_state
        self._fitted = False

    def fit(self, X, y):
        kf = KFold(n_splits=self.n_folds, shuffle=True, random_state=self.random_state)
        n_samples = X.shape[0]
        n_models = len(self.base_models)
        oof_preds = np.zeros((n_samples, n_models))

        for i, (name, model) in enumerate(self.base_models):
            print(f"  [WSEL] Generating OOF predictions for {name}...")
            for train_idx, val_idx in kf.split(X):
                X_tr = X.iloc[train_idx] if isinstance(X, pd.DataFrame) else X[train_idx]
                y_tr = y[train_idx]
                model.fit(X_tr, y_tr)
                X_val = X.iloc[val_idx] if isinstance(X, pd.DataFrame) else X[val_idx]
                oof_preds[val_idx, i] = model.predict(X_val)

        # Train meta-learner on OOF predictions
        self.meta_learner.fit(oof_preds, y)

        # Refit all base models on full data
        for name, model in self.base_models:
            model.fit(X, y)

        self._fitted = True
        weights = self.meta_learner.coef_
        print(f"  [WSEL] Meta-learner weights: {dict(zip([n for n, _ in self.base_models], weights))}")
        return self

    def predict(self, X):
        preds = np.column_stack([model.predict(X) for _, model in self.base_models])
        return self.meta_learner.predict(preds)


# ============================================================
# Section 4: Baselines
# ============================================================

def get_baseline_models():
    """Returns baseline models without hyperparameter optimization."""
    return [
        ('LR', LinearRegression()),
        ('SVR-RBF', SVR(kernel='rbf', C=10.0, gamma='scale')),
        ('RF-Base', RandomForestRegressor(n_estimators=100, random_state=RANDOM_STATE)),
        ('XGBoost-Base', xgb.XGBRegressor(n_estimators=100, random_state=RANDOM_STATE, verbosity=0)),
    ]


# ============================================================
# Section 5: Evaluation
# ============================================================

def evaluate_model(model, X_train, X_test, y_train, y_test):
    """Compute all evaluation metrics."""
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)

    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    mae = mean_absolute_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    mape = np.mean(np.abs((y_test - y_pred) / (y_test + 1e-8))) * 100

    return {
        'RMSE': rmse,
        'MAE': mae,
        'R2': r2,
        'MAPE': mape,
        'y_pred': y_pred,
    }


def cross_val_evaluate(model, X, y, n_folds=N_FOLDS):
    """Compute cross-validated metrics."""
    kf = KFold(n_splits=n_folds, shuffle=True, random_state=RANDOM_STATE)
    rmse_list, mae_list, r2_list, mape_list = [], [], [], []

    for train_idx, val_idx in kf.split(X):
        X_tr = X.iloc[train_idx] if isinstance(X, pd.DataFrame) else X[train_idx]
        X_val = X.iloc[val_idx] if isinstance(X, pd.DataFrame) else X[val_idx]
        y_tr, y_val = y[train_idx], y[val_idx]

        model.fit(X_tr, y_tr)
        y_pred = model.predict(X_val)

        rmse_list.append(np.sqrt(mean_squared_error(y_val, y_pred)))
        mae_list.append(mean_absolute_error(y_val, y_pred))
        r2_list.append(r2_score(y_val, y_pred))
        mape_list.append(np.mean(np.abs((y_val - y_pred) / (y_val + 1e-8))) * 100)

    return {
        'RMSE_mean': np.mean(rmse_list), 'RMSE_std': np.std(rmse_list),
        'MAE_mean': np.mean(mae_list), 'MAE_std': np.std(mae_list),
        'R2_mean': np.mean(r2_list), 'R2_std': np.std(r2_list),
        'MAPE_mean': np.mean(mape_list), 'MAPE_std': np.std(mape_list),
    }


def build_results_table(baseline_results, pce_results, ablation_results):
    """Build a formatted results DataFrame."""
    rows = []

    for name, res in baseline_results.items():
        rows.append({
            'Model': name,
            'RMSE (MPa)': f"{res['RMSE_mean']:.3f} ± {res['RMSE_std']:.3f}",
            'MAE (MPa)': f"{res['MAE_mean']:.3f} ± {res['MAE_std']:.3f}",
            'R²': f"{res['R2_mean']:.4f} ± {res['R2_std']:.4f}",
            'MAPE (%)': f"{res['MAPE_mean']:.2f} ± {res['MAPE_std']:.2f}",
            'RMSE_val': res['RMSE_mean'],
            'R2_val': res['R2_mean'],
            'MAPE_val': res['MAPE_mean'],
        })

    for name, res in pce_results.items():
        rows.append({
            'Model': name,
            'RMSE (MPa)': f"{res['RMSE_mean']:.3f} ± {res['RMSE_std']:.3f}",
            'MAE (MPa)': f"{res['MAE_mean']:.3f} ± {res['MAE_std']:.3f}",
            'R²': f"{res['R2_mean']:.4f} ± {res['R2_std']:.4f}",
            'MAPE (%)': f"{res['MAPE_mean']:.2f} ± {res['MAPE_std']:.2f}",
            'RMSE_val': res['RMSE_mean'],
            'R2_val': res['R2_mean'],
            'MAPE_val': res['MAPE_mean'],
        })

    for name, res in ablation_results.items():
        rows.append({
            'Model': name,
            'RMSE (MPa)': f"{res['RMSE_mean']:.3f} ± {res['RMSE_std']:.3f}",
            'MAE (MPa)': f"{res['MAE_mean']:.3f} ± {res['MAE_std']:.3f}",
            'R²': f"{res['R2_mean']:.4f} ± {res['R2_std']:.4f}",
            'MAPE (%)': f"{res['MAPE_mean']:.2f} ± {res['MAPE_std']:.2f}",
            'RMSE_val': res['RMSE_mean'],
            'R2_val': res['R2_mean'],
            'MAPE_val': res['MAPE_mean'],
        })

    df = pd.DataFrame(rows)
    return df


# ============================================================
# Section 6: Visualization
# ============================================================

def plot_results_comparison(baseline_results, pce_results, ablation_results, save_dir=OUTPUT_DIR):
    """Bar chart comparing all models."""
    all_results = {**baseline_results, **pce_results, **ablation_results}

    fig, axes = plt.subplots(1, 3, figsize=(18, 5))

    models = list(all_results.keys())
    colors = (['#95a5a6'] * len(baseline_results) +
              ['#2ecc71'] * len(pce_results) +
              ['#e74c3c'] * len(ablation_results))

    # RMSE
    rmse_vals = [all_results[m]['RMSE_mean'] for m in models]
    rmse_errs = [all_results[m]['RMSE_std'] for m in models]
    axes[0].barh(models, rmse_vals, xerr=rmse_errs, color=colors, capsize=3)
    axes[0].set_xlabel('RMSE (MPa)')
    axes[0].set_title('RMSE Comparison (↓ lower is better)')
    axes[0].invert_yaxis()

    # R²
    r2_vals = [all_results[m]['R2_mean'] for m in models]
    r2_errs = [all_results[m]['R2_std'] for m in models]
    axes[1].barh(models, r2_vals, xerr=r2_errs, color=colors, capsize=3)
    axes[1].set_xlabel('R²')
    axes[1].set_title('R² Comparison (↑ higher is better)')
    axes[1].invert_yaxis()

    # MAPE
    mape_vals = [all_results[m]['MAPE_mean'] for m in models]
    mape_errs = [all_results[m]['MAPE_std'] for m in models]
    axes[2].barh(models, mape_vals, xerr=mape_errs, color=colors, capsize=3)
    axes[2].set_xlabel('MAPE (%)')
    axes[2].set_title('MAPE Comparison (↓ lower is better)')
    axes[2].invert_yaxis()

    plt.suptitle('Model Performance Comparison', fontsize=16, y=1.02)
    plt.tight_layout()
    fig.savefig(os.path.join(save_dir, 'fig_model_comparison.png'), dpi=150)
    plt.close()
    print(f"[PLOT] Saved: fig_model_comparison.png")


def plot_ablation_study(ablation_results, save_dir=OUTPUT_DIR):
    """Ablation study waterfall chart — contribution of each component."""
    fig, axes = plt.subplots(1, 2, figsize=(14, 5))

    models = list(ablation_results.keys())
    rmse_vals = [ablation_results[m]['RMSE_mean'] for m in models]
    r2_vals = [ablation_results[m]['R2_mean'] for m in models]

    x = np.arange(len(models))
    width = 0.35

    # RMSE
    bars1 = axes[0].bar(x, rmse_vals, width, color=['#2ecc71', '#e74c3c', '#e74c3c', '#e74c3c'])
    axes[0].set_xticks(x)
    axes[0].set_xticklabels(models, rotation=20, ha='right', fontsize=9)
    axes[0].set_ylabel('RMSE (MPa)')
    axes[0].set_title('Ablation Study — RMSE')
    for bar, val in zip(bars1, rmse_vals):
        axes[0].text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.02,
                     f'{val:.3f}', ha='center', va='bottom', fontsize=9)

    # R²
    bars2 = axes[1].bar(x, r2_vals, width, color=['#2ecc71', '#e74c3c', '#e74c3c', '#e74c3c'])
    axes[1].set_xticks(x)
    axes[1].set_xticklabels(models, rotation=20, ha='right', fontsize=9)
    axes[1].set_ylabel('R²')
    axes[1].set_title('Ablation Study — R²')
    for bar, val in zip(bars2, r2_vals):
        axes[1].text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.002,
                     f'{val:.4f}', ha='center', va='bottom', fontsize=9)

    plt.suptitle('Ablation Study: Component Contribution Analysis', fontsize=14)
    plt.tight_layout()
    fig.savefig(os.path.join(save_dir, 'fig_ablation.png'), dpi=150)
    plt.close()
    print(f"[PLOT] Saved: fig_ablation.png")


def plot_shap_analysis(model, X, feature_names, save_dir=OUTPUT_DIR, title_suffix=''):
    """SHAP feature importance analysis."""
    try:
        explainer = shap.TreeExplainer(model)
        shap_values = explainer.shap_values(X)

        fig, axes = plt.subplots(1, 2, figsize=(14, 6))

        # Summary plot
        shap.summary_plot(shap_values, X, feature_names=feature_names,
                          show=False, plot_size=(7, 6))
        fig2 = plt.gcf()
        fig2.savefig(os.path.join(save_dir, f'fig_shap_summary{title_suffix}.png'), dpi=150)
        plt.close(fig2)

        # Bar plot (mean |SHAP|)
        shap.summary_plot(shap_values, X, feature_names=feature_names,
                          plot_type='bar', show=False, plot_size=(7, 6))
        fig3 = plt.gcf()
        fig3.savefig(os.path.join(save_dir, f'fig_shap_bar{title_suffix}.png'), dpi=150)
        plt.close(fig3)

        print(f"[PLOT] Saved: fig_shap_summary{title_suffix}.png, fig_shap_bar{title_suffix}.png")
    except Exception as e:
        print(f"[WARN] SHAP analysis failed: {e}")


def plot_prediction_scatter(y_true, y_pred, model_name, save_dir=OUTPUT_DIR):
    """Predicted vs Actual scatter plot."""
    fig, ax = plt.subplots(figsize=(6, 6))
    ax.scatter(y_true, y_pred, alpha=0.6, s=20, c='steelblue', edgecolors='white', linewidth=0.3)
    ax.plot([y_true.min(), y_true.max()], [y_true.min(), y_true.max()],
            'r--', linewidth=1.5, label='Ideal (y=x)')

    rmse = np.sqrt(mean_squared_error(y_true, y_pred))
    r2 = r2_score(y_true, y_pred)

    ax.set_xlabel('Actual Strength (MPa)')
    ax.set_ylabel('Predicted Strength (MPa)')
    ax.set_title(f'{model_name}\nRMSE={rmse:.2f} MPa, R²={r2:.4f}')
    ax.legend(loc='upper left')
    ax.set_aspect('equal')

    # Add ±15% error band
    x_range = np.linspace(y_true.min(), y_true.max(), 100)
    ax.fill_between(x_range, x_range * 0.85, x_range * 1.15,
                    alpha=0.1, color='gray', label='±15% error')
    ax.legend(loc='upper left')

    plt.tight_layout()
    fname = f'fig_scatter_{model_name.replace(" ", "_")}.png'
    fig.savefig(os.path.join(save_dir, fname), dpi=150)
    plt.close()
    print(f"[PLOT] Saved: {fname}")


def plot_residuals(y_true, y_pred, model_name, save_dir=OUTPUT_DIR):
    """Residuals plot."""
    residuals = y_true - y_pred

    fig, axes = plt.subplots(1, 2, figsize=(12, 4))

    # Residuals vs Predicted
    axes[0].scatter(y_pred, residuals, alpha=0.5, s=15, c='steelblue')
    axes[0].axhline(y=0, color='r', linestyle='--', linewidth=1)
    axes[0].set_xlabel('Predicted Strength (MPa)')
    axes[0].set_ylabel('Residual (MPa)')
    axes[0].set_title(f'{model_name} — Residuals vs Predicted')

    # Residuals histogram
    axes[1].hist(residuals, bins=30, color='steelblue', edgecolor='white', alpha=0.8)
    axes[1].axvline(x=0, color='r', linestyle='--', linewidth=1)
    axes[1].set_xlabel('Residual (MPa)')
    axes[1].set_ylabel('Frequency')
    axes[1].set_title(f'{model_name} — Residual Distribution')

    plt.tight_layout()
    fname = f'fig_residuals_{model_name.replace(" ", "_")}.png'
    fig.savefig(os.path.join(save_dir, fname), dpi=150)
    plt.close()
    print(f"[PLOT] Saved: {fname}")


# ============================================================
# Section 7: Main Experiment Pipeline
# ============================================================

def run_experiments():
    """Main pipeline: runs the complete experiment and generates all outputs."""
    print("=" * 70)
    print("PCE-Net Experiment Pipeline")
    print("Physics-informed Coupled Ensemble Network")
    print("=" * 70)

    # ---- Step 1: Data Loading ----
    print("\n" + "=" * 50)
    print("[STEP 1] Loading data...")
    print("=" * 50)
    X_raw, y, _ = load_concrete_data()

    # ---- Step 2: Data Exploration ----
    print("\n" + "=" * 50)
    print("[STEP 2] Data exploration...")
    print("=" * 50)
    data_exploration(X_raw, y)

    # ---- Step 3: PFEL — Physics Feature Enhancement ----
    print("\n" + "=" * 50)
    print("[STEP 3] Physics Feature Enhancement Layer (PFEL)...")
    print("=" * 50)
    X_enhanced, enhanced_features = physics_feature_enhancement(X_raw)
    correlation_analysis(X_enhanced, y)

    # Standardize features
    scaler = StandardScaler()
    X_scaled = pd.DataFrame(scaler.fit_transform(X_enhanced), columns=enhanced_features)

    # ---- Step 4: Train/Test Split ----
    print("\n" + "=" * 50)
    print("[STEP 4] Setting up train/test split...")
    print("=" * 50)
    from sklearn.model_selection import train_test_split
    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=0.2, random_state=RANDOM_STATE
    )
    print(f"  Train: {X_train.shape[0]} samples, Test: {X_test.shape[0]} samples")

    # ---- Step 4.5: Baseline on RAW features (for comparison) ----
    print("\n" + "=" * 50)
    print("[STEP 4.5] Baselines on RAW features (without PFEL)...")
    print("=" * 50)
    X_raw_scaled = pd.DataFrame(
        scaler.fit_transform(X_raw), columns=RAW_FEATURES
    )
    Xr_train, Xr_test, yr_train, yr_test = train_test_split(
        X_raw_scaled, y, test_size=0.2, random_state=RANDOM_STATE
    )

    baseline_raw_results = {}
    for name, model in get_baseline_models():
        print(f"  Evaluating {name} on raw features...")
        baseline_raw_results[f'{name} (raw)'] = cross_val_evaluate(model, X_raw_scaled, y)

    # ---- Step 5: Baseline Models (with PFEL features) ----
    print("\n" + "=" * 50)
    print("[STEP 5] Baseline models (with PFEL enhanced features)...")
    print("=" * 50)
    baseline_results = {}
    for name, model in get_baseline_models():
        print(f"  Evaluating {name}...")
        baseline_results[name] = cross_val_evaluate(model, X_scaled, y)

    # ---- Step 6: Bayesian Optimization + Optimized Models ----
    print("\n" + "=" * 50)
    print("[STEP 6] Bayesian Optimization (Optuna TPE)...")
    print("=" * 50)
    bo = BayesianOptimizer(n_trials=N_TRIALS_BO)

    print("  Optimizing XGBoost...")
    xgb_opt = bo.optimize_xgboost(X_scaled, y)
    print(f"    Best params: {bo.best_params_.get('xgboost', {})}")

    print("  Optimizing LightGBM...")
    lgb_opt = bo.optimize_lightgbm(X_scaled, y)
    print(f"    Best params: {bo.best_params_.get('lightgbm', {})}")

    print("  Optimizing CatBoost...")
    cb_opt = bo.optimize_catboost(X_scaled, y)
    print(f"    Best params: {bo.best_params_.get('catboost', {})}")

    print("  Optimizing Random Forest...")
    rf_opt = bo.optimize_rf(X_scaled, y)
    print(f"    Best params: {bo.best_params_.get('rf', {})}")

    # Individual optimized model results
    opt_results = {}
    opt_models = [
        ('RF-Optimized', rf_opt),
        ('XGBoost-Optimized', xgb_opt),
        ('LightGBM-Optimized', lgb_opt),
        ('CatBoost-Optimized', cb_opt),
    ]
    for name, model in opt_models:
        print(f"  Cross-validating {name}...")
        opt_results[name] = cross_val_evaluate(model, X_scaled, y)

    # ---- Step 7: PCE-Net (Full) — PFEL + BO + WSEL ----
    print("\n" + "=" * 50)
    print("[STEP 7] PCE-Net (Full): PFEL + BO + WSEL...")
    print("=" * 50)

    pce_base_models = [
        ('XGBoost', xgb_opt),
        ('LightGBM', lgb_opt),
        ('CatBoost', cb_opt),
        ('RandomForest', rf_opt),
    ]

    wsel = WeightedStackingEnsemble(base_models=pce_base_models, n_folds=N_FOLDS)
    wsel.fit(X_scaled, y)

    pce_results = {}
    pce_results['PCE-Net (Full)'] = cross_val_evaluate(wsel, X_scaled, y)

    # ---- Step 8: Ablation Studies ----
    print("\n" + "=" * 50)
    print("[STEP 8] Ablation Studies...")
    print("=" * 50)

    ablation_results = {}
    ablation_results['PCE-Net (Full)'] = pce_results['PCE-Net (Full)']

    # Ablation-1: Remove PFEL (use only 8 raw features, but with BO + Stacking)
    print("  Ablation-1: Without PFEL (raw features only)...")
    Xr_train, Xr_test, yr_train, yr_test = train_test_split(
        X_raw_scaled, y, test_size=0.2, random_state=RANDOM_STATE
    )
    bo_raw = BayesianOptimizer(n_trials=N_TRIALS_BO)
    xgb_raw = bo_raw.optimize_xgboost(X_raw_scaled, y)
    lgb_raw = bo_raw.optimize_lightgbm(X_raw_scaled, y)
    cb_raw = bo_raw.optimize_catboost(X_raw_scaled, y)
    rf_raw = bo_raw.optimize_rf(X_raw_scaled, y)
    wsel_no_pfel = WeightedStackingEnsemble(
        base_models=[('XGBoost', xgb_raw), ('LightGBM', lgb_raw),
                     ('CatBoost', cb_raw), ('RandomForest', rf_raw)],
        n_folds=N_FOLDS
    )
    wsel_no_pfel.fit(X_raw_scaled, y)
    ablation_results['Ablation: w/o PFEL'] = cross_val_evaluate(wsel_no_pfel, X_raw_scaled, y)

    # Ablation-2: Remove BO (use default params + PFEL + Stacking)
    print("  Ablation-2: Without BO (default params)...")
    default_models = [
        ('XGBoost', xgb.XGBRegressor(n_estimators=100, random_state=RANDOM_STATE, verbosity=0)),
        ('LightGBM', lgb.LGBMRegressor(n_estimators=100, random_state=RANDOM_STATE, verbosity=-1)),
        ('CatBoost', CatBoostRegressor(iterations=100, random_seed=RANDOM_STATE, verbose=0)),
        ('RandomForest', RandomForestRegressor(n_estimators=100, random_state=RANDOM_STATE)),
    ]
    wsel_no_bo = WeightedStackingEnsemble(base_models=default_models, n_folds=N_FOLDS)
    wsel_no_bo.fit(X_scaled, y)
    ablation_results['Ablation: w/o BO'] = cross_val_evaluate(wsel_no_bo, X_scaled, y)

    # Ablation-3: Remove WSEL (best single model with PFEL + BO)
    print("  Ablation-3: Without WSEL (best single model)...")
    ablation_results['Ablation: w/o Stacking'] = opt_results['CatBoost-Optimized']

    # ---- Step 9: Visualization ----
    print("\n" + "=" * 50)
    print("[STEP 9] Generating visualizations...")
    print("=" * 50)

    all_results_for_plot = {
        **baseline_results,
        **opt_results,
    }
    plot_results_comparison(all_results_for_plot, pce_results, ablation_results)

    # Ablation chart
    plot_ablation_study(ablation_results)

    # SHAP for best model (XGBoost optimized)
    print("  Computing SHAP values...")
    xgb_opt.fit(X_train, y_train)
    plot_shap_analysis(xgb_opt, X_test, enhanced_features, title_suffix='_XGBoost')

    # Prediction scatter for PCE-Net
    wsel.fit(X_train, y_train)
    y_pred_pce = wsel.predict(X_test)
    plot_prediction_scatter(y_test, y_pred_pce, 'PCE-Net (Full)')
    plot_residuals(y_test, y_pred_pce, 'PCE-Net (Full)')

    # ---- Step 10: Results Summary ----
    print("\n" + "=" * 70)
    print("[RESULTS SUMMARY]")
    print("=" * 70)

    df_results = build_results_table(baseline_results, {**opt_results, **pce_results}, ablation_results)
    display_cols = ['Model', 'RMSE (MPa)', 'MAE (MPa)', 'R²', 'MAPE (%)']
    print(df_results[display_cols].to_string(index=False))

    # Save results to CSV
    csv_path = os.path.join(OUTPUT_DIR, 'results_summary.csv')
    df_results.to_csv(csv_path, index=False)
    print(f"\n[INFO] Results saved to {csv_path}")

    # Compute improvement
    best_baseline_r2 = max(r['R2_mean'] for r in baseline_results.values())
    pce_r2 = pce_results['PCE-Net (Full)']['R2_mean']
    improvement = (pce_r2 - best_baseline_r2) / (1 - best_baseline_r2) * 100
    print(f"\n{'='*50}")
    print(f"Best Baseline R²: {best_baseline_r2:.4f}")
    print(f"PCE-Net (Full) R²: {pce_r2:.4f}")
    print(f"Relative Improvement: {improvement:.1f}%")
    print(f"{'='*50}")

    return {
        'baseline_results': baseline_results,
        'baseline_raw_results': baseline_raw_results,
        'opt_results': opt_results,
        'pce_results': pce_results,
        'ablation_results': ablation_results,
        'df_results': df_results,
        'best_params': bo.best_params_,
        'X_test': X_test,
        'y_test': y_test,
        'y_pred_pce': y_pred_pce,
        'enhanced_features': enhanced_features,
    }


if __name__ == '__main__':
    results = run_experiments()
    print("\n[DONE] All experiments completed successfully.")
