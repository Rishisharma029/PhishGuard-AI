import os
import pickle
from typing import Any, Optional
from loguru import logger

class ModelStore:
    """
    Handles loading, serialization, and retrieval of trained ML models.
    """
    MODEL_DIR = os.path.dirname(os.path.abspath(__file__))
    DEFAULT_FILENAME = "baseline_lr.pkl"

    @classmethod
    def get_model_path(cls, filename: str = DEFAULT_FILENAME) -> str:
        return os.path.join(cls.MODEL_DIR, filename)

    @classmethod
    def save(cls, model: Any, filename: str = DEFAULT_FILENAME) -> str:
        """Serialize and save model to disk."""
        path = cls.get_model_path(filename)
        os.makedirs(cls.MODEL_DIR, exist_ok=True)
        with open(path, "wb") as f:
            pickle.dump(model, f)
        logger.info(f"[ModelStore] Saved model to: {path}")
        return path

    @classmethod
    def load(cls, filename: str = DEFAULT_FILENAME) -> Optional[Any]:
        """Deserialize and load model from disk."""
        path = cls.get_model_path(filename)
        if not os.path.exists(path):
            logger.warning(f"[ModelStore] Model file not found at: {path}")
            return None
        try:
            with open(path, "rb") as f:
                model = pickle.load(f)
            logger.info(f"[ModelStore] Loaded model from: {path}")
            return model
        except Exception as e:
            logger.error(f"[ModelStore] Failed to load model: {e}")
            return None
