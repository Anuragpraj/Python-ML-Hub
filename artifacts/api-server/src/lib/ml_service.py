"""
Python ML service using scikit-learn for training and prediction.
Called from Node.js via child_process.
"""
import json
import sys
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier, GradientBoostingRegressor, GradientBoostingClassifier
from sklearn.svm import SVR, SVC
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    mean_squared_error, r2_score, accuracy_score, confusion_matrix
)
from sklearn.preprocessing import LabelEncoder, StandardScaler
import pickle
import base64
import warnings
warnings.filterwarnings('ignore')


def get_house_price_data():
    np.random.seed(42)
    n = 500
    sqft = np.random.randint(500, 5000, n)
    bedrooms = np.random.randint(1, 6, n)
    bathrooms = np.random.randint(1, 5, n)
    age = np.random.randint(0, 100, n)
    garage = np.random.randint(0, 4, n)
    lot_size = np.random.randint(1000, 20000, n)
    price = (
        sqft * 120 +
        bedrooms * 15000 +
        bathrooms * 12000 -
        age * 800 +
        garage * 10000 +
        lot_size * 5 +
        np.random.normal(0, 20000, n)
    )
    price = np.maximum(price, 50000)
    df = pd.DataFrame({
        'sqft': sqft,
        'bedrooms': bedrooms,
        'bathrooms': bathrooms,
        'age_years': age,
        'garage_spaces': garage,
        'lot_size_sqft': lot_size,
        'price': price.astype(int)
    })
    return df


def get_iris_data():
    from sklearn.datasets import load_iris
    iris = load_iris()
    df = pd.DataFrame(iris.data, columns=['sepal_length', 'sepal_width', 'petal_length', 'petal_width'])
    df['species'] = [iris.target_names[t] for t in iris.target]
    return df


def get_wine_data():
    from sklearn.datasets import load_wine
    wine = load_wine()
    df = pd.DataFrame(wine.data, columns=[n.replace(' ', '_').replace('/', '_') for n in wine.feature_names])
    df['wine_class'] = [wine.target_names[t] for t in wine.target]
    return df


DATASETS = {
    1: {
        "name": "House Prices",
        "description": "Predict house prices based on features like size, bedrooms, and location attributes.",
        "taskType": "regression",
        "targetColumn": "price",
        "getter": get_house_price_data
    },
    2: {
        "name": "Iris Flower Classification",
        "description": "Classify iris flowers into 3 species based on sepal and petal measurements.",
        "taskType": "classification",
        "targetColumn": "species",
        "getter": get_iris_data
    },
    3: {
        "name": "Wine Quality Classification",
        "description": "Classify wines into quality classes based on chemical properties.",
        "taskType": "classification",
        "targetColumn": "wine_class",
        "getter": get_wine_data
    }
}


def get_feature_info(df, feature_name):
    col = df[feature_name]
    if pd.api.types.is_numeric_dtype(col):
        return {
            "name": feature_name,
            "type": "numeric",
            "min": float(col.min()),
            "max": float(col.max()),
            "mean": float(col.mean()),
            "uniqueValues": None
        }
    else:
        return {
            "name": feature_name,
            "type": "categorical",
            "min": None,
            "max": None,
            "mean": None,
            "uniqueValues": int(col.nunique())
        }


def list_datasets():
    result = []
    for dataset_id, meta in DATASETS.items():
        df = meta["getter"]()
        feature_cols = [c for c in df.columns if c != meta["targetColumn"]]
        result.append({
            "id": dataset_id,
            "name": meta["name"],
            "description": meta["description"],
            "rowCount": len(df),
            "featureCount": len(feature_cols),
            "targetColumn": meta["targetColumn"],
            "taskType": meta["taskType"],
            "createdAt": "2024-01-01T00:00:00Z"
        })
    return result


def get_dataset(dataset_id):
    meta = DATASETS.get(dataset_id)
    if not meta:
        return None
    df = meta["getter"]()
    feature_cols = [c for c in df.columns if c != meta["targetColumn"]]
    features = [get_feature_info(df, f) for f in feature_cols]
    sample = df.head(20).to_dict(orient='records')
    # Convert numpy types
    for row in sample:
        for k, v in row.items():
            if isinstance(v, (np.integer,)):
                row[k] = int(v)
            elif isinstance(v, (np.floating,)):
                row[k] = float(v)
    return {
        "id": dataset_id,
        "name": meta["name"],
        "description": meta["description"],
        "rowCount": len(df),
        "featureCount": len(feature_cols),
        "targetColumn": meta["targetColumn"],
        "taskType": meta["taskType"],
        "features": features,
        "sampleData": sample,
        "createdAt": "2024-01-01T00:00:00Z"
    }


def get_dataset_stats(dataset_id):
    meta = DATASETS.get(dataset_id)
    if not meta:
        return None
    df = meta["getter"]()
    feature_cols = [c for c in df.columns if c != meta["targetColumn"]]
    
    feature_stats = []
    for fname in feature_cols:
        col = df[fname]
        stat = {"name": fname, "nullCount": int(col.isna().sum()), "distribution": []}
        if pd.api.types.is_numeric_dtype(col):
            stat["mean"] = float(col.mean())
            stat["std"] = float(col.std())
            stat["min"] = float(col.min())
            stat["max"] = float(col.max())
            stat["median"] = float(col.median())
            # histogram with 10 bins
            counts, edges = np.histogram(col.dropna(), bins=10)
            stat["distribution"] = [
                {"label": f"{edges[i]:.1f}-{edges[i+1]:.1f}", "count": int(counts[i]), "value": float((edges[i]+edges[i+1])/2)}
                for i in range(len(counts))
            ]
        else:
            stat["mean"] = None
            stat["std"] = None
            stat["min"] = None
            stat["max"] = None
            stat["median"] = None
            vc = col.value_counts()
            stat["distribution"] = [
                {"label": str(k), "count": int(v), "value": None}
                for k, v in vc.items()
            ]
        feature_stats.append(stat)
    
    # Target distribution
    target_col = df[meta["targetColumn"]]
    if pd.api.types.is_numeric_dtype(target_col):
        counts, edges = np.histogram(target_col.dropna(), bins=10)
        target_dist = [
            {"label": f"{edges[i]:.1f}-{edges[i+1]:.1f}", "count": int(counts[i]), "value": float((edges[i]+edges[i+1])/2)}
            for i in range(len(counts))
        ]
    else:
        vc = target_col.value_counts()
        target_dist = [{"label": str(k), "count": int(v), "value": None} for k, v in vc.items()]
    
    return {
        "datasetId": dataset_id,
        "features": feature_stats,
        "targetDistribution": target_dist
    }


def get_dataset_correlations(dataset_id):
    meta = DATASETS.get(dataset_id)
    if not meta:
        return None
    df = meta["getter"]()
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    if not numeric_cols:
        return {"datasetId": dataset_id, "features": [], "matrix": []}
    corr = df[numeric_cols].corr().round(4)
    return {
        "datasetId": dataset_id,
        "features": list(corr.columns),
        "matrix": corr.values.tolist()
    }


def train_model(dataset_id, algorithm_type, target_column, feature_columns, hyperparams=None):
    meta = DATASETS.get(dataset_id)
    if not meta:
        return {"error": f"Dataset {dataset_id} not found"}
    
    df = meta["getter"]()
    task_type = meta["taskType"]
    
    X = df[feature_columns].copy()
    y = df[target_column].copy()
    
    # Encode categorical features
    label_encoders = {}
    for col in X.columns:
        if X[col].dtype == object:
            le = LabelEncoder()
            X[col] = le.fit_transform(X[col].astype(str))
            label_encoders[col] = list(le.classes_)
    
    target_encoder = None
    target_classes = None
    if y.dtype == object:
        le = LabelEncoder()
        target_classes = list(le.classes_)
        y = le.fit_transform(y.astype(str))
        target_encoder = list(le.classes_)
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Build model
    if algorithm_type == "linear_regression":
        model = LinearRegression()
    elif algorithm_type == "random_forest":
        if task_type == "regression":
            model = RandomForestRegressor(n_estimators=100, random_state=42)
        else:
            model = RandomForestClassifier(n_estimators=100, random_state=42)
    elif algorithm_type == "gradient_boosting":
        if task_type == "regression":
            model = GradientBoostingRegressor(n_estimators=100, random_state=42)
        else:
            model = GradientBoostingClassifier(n_estimators=100, random_state=42)
    elif algorithm_type == "logistic_regression":
        model = LogisticRegression(random_state=42, max_iter=1000)
    elif algorithm_type == "svm":
        if task_type == "regression":
            model = SVR()
        else:
            model = SVC(probability=True, random_state=42)
    elif algorithm_type == "knn":
        k = (hyperparams or {}).get("n_neighbors", 5)
        if task_type == "regression":
            model = KNeighborsRegressor(n_neighbors=k)
        else:
            model = KNeighborsClassifier(n_neighbors=k)
    else:
        return {"error": f"Unknown algorithm: {algorithm_type}"}
    
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)
    
    metrics = {}
    confusion_mat = None
    if task_type == "regression":
        mse = mean_squared_error(y_test, y_pred)
        metrics["rmse"] = float(np.sqrt(mse))
        metrics["r2Score"] = float(r2_score(y_test, y_pred))
        metrics["accuracy"] = None
    else:
        metrics["accuracy"] = float(accuracy_score(y_test, y_pred))
        metrics["rmse"] = None
        metrics["r2Score"] = None
        cm = confusion_matrix(y_test, y_pred)
        if target_classes:
            confusion_mat = {
                "labels": target_classes,
                "matrix": cm.tolist()
            }
        else:
            unique_labels = sorted(set(y_test.tolist() + y_pred.tolist()))
            confusion_mat = {
                "labels": [str(l) for l in unique_labels],
                "matrix": cm.tolist()
            }
    
    # Feature importances
    feature_importances = []
    if hasattr(model, 'feature_importances_'):
        importances = model.feature_importances_
        for fname, imp in zip(feature_columns, importances):
            feature_importances.append({"feature": fname, "importance": float(imp)})
        feature_importances.sort(key=lambda x: x["importance"], reverse=True)
    elif hasattr(model, 'coef_'):
        coef = model.coef_
        if len(coef.shape) > 1:
            coef = np.abs(coef).mean(axis=0)
        else:
            coef = np.abs(coef)
        total = coef.sum() or 1
        for fname, c in zip(feature_columns, coef):
            feature_importances.append({"feature": fname, "importance": float(c / total)})
        feature_importances.sort(key=lambda x: x["importance"], reverse=True)
    
    # Input feature info
    df_orig = meta["getter"]()
    input_features = [get_feature_info(df_orig, f) for f in feature_columns]
    
    # Serialize model
    model_bytes = pickle.dumps({
        "model": model,
        "label_encoders": label_encoders,
        "target_encoder": target_encoder,
        "target_classes": target_classes,
        "feature_columns": feature_columns,
        "task_type": task_type
    })
    model_b64 = base64.b64encode(model_bytes).decode('utf-8')
    
    return {
        "metrics": metrics,
        "featureImportances": feature_importances,
        "inputFeatures": input_features,
        "confusionMatrix": confusion_mat,
        "modelData": model_b64,
        "taskType": task_type
    }


def predict(model_data_b64, features):
    model_bytes = base64.b64decode(model_data_b64)
    data = pickle.loads(model_bytes)
    model = data["model"]
    label_encoders = data["label_encoders"]
    target_encoder = data["target_encoder"]
    target_classes = data["target_classes"]
    feature_columns = data["feature_columns"]
    task_type = data["task_type"]
    
    row = {}
    for fname in feature_columns:
        val = features.get(fname)
        if val is None:
            return {"error": f"Missing feature: {fname}"}
        if fname in label_encoders:
            classes = label_encoders[fname]
            if str(val) not in classes:
                return {"error": f"Unknown category '{val}' for feature '{fname}'"}
            row[fname] = classes.index(str(val))
        else:
            row[fname] = float(val)
    
    X = pd.DataFrame([row], columns=feature_columns)
    pred = model.predict(X)[0]
    
    result = {"prediction": float(pred), "predictionLabel": None, "confidence": None, "probabilities": None}
    
    if task_type == "classification":
        label_idx = int(pred)
        if target_encoder:
            result["predictionLabel"] = target_encoder[label_idx]
        else:
            result["predictionLabel"] = str(int(pred))
        
        if hasattr(model, 'predict_proba'):
            probs = model.predict_proba(X)[0]
            result["confidence"] = float(probs.max())
            if target_encoder:
                result["probabilities"] = {target_encoder[i]: float(p) for i, p in enumerate(probs)}
            else:
                result["probabilities"] = {str(i): float(p) for i, p in enumerate(probs)}
    
    return result


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    payload = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
    
    try:
        if cmd == "list_datasets":
            result = list_datasets()
        elif cmd == "get_dataset":
            result = get_dataset(payload["id"])
        elif cmd == "get_dataset_stats":
            result = get_dataset_stats(payload["id"])
        elif cmd == "get_dataset_correlations":
            result = get_dataset_correlations(payload["id"])
        elif cmd == "train_model":
            result = train_model(
                payload["datasetId"],
                payload["algorithmType"],
                payload["targetColumn"],
                payload["featureColumns"],
                payload.get("hyperparameters")
            )
        elif cmd == "predict":
            result = predict(payload["modelData"], payload["features"])
        else:
            result = {"error": f"Unknown command: {cmd}"}
        
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
