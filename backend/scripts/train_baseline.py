"""
PhishGuard AI — Baseline Model Training Script
==============================================
Generates a representative synthetic dataset based on our 22 fast-path features,
trains a scikit-learn LogisticRegression classifier, and saves it via ModelStore.

Run using:
    python scripts/train_baseline.py
"""
import sys
import os
import random
import numpy as np
from sklearn.linear_model import LogisticRegression

# Ensure the backend/ directory is on the path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.features.scanner.ml.model_store import ModelStore
from app.features.scanner.analysis.ml_analyzer import MLAnalyzer

def generate_synthetic_data(num_samples: int = 2000):
    """
    Generate synthetic feature vectors for training the classifier.
    Assumes binary classes: 0 = Benign, 1 = Phishing.
    """
    # Fix seed for reproducibility
    random.seed(42)
    np.random.seed(42)
    
    features = MLAnalyzer.FEATURE_KEYS
    X = []
    y = []

    for _ in range(num_samples):
        # 50% benign, 50% phishing split
        is_phishing = random.choice([0, 1])
        vec = []
        
        for feat in features:
            val = 0.0
            if is_phishing:
                # Malicious distribution
                if feat == "url.length":
                    val = random.randint(60, 120)
                elif feat == "url.entropy":
                    val = random.uniform(3.6, 4.8)
                elif feat == "url.digit_ratio":
                    val = random.uniform(0.1, 0.4)
                elif feat == "url.symbol_count":
                    val = random.randint(3, 10)
                elif feat == "url.subdomain_depth":
                    val = random.randint(2, 6)
                elif feat == "url.is_ip":
                    val = 1.0 if random.random() < 0.15 else 0.0
                elif feat == "url.has_port":
                    val = 1.0 if random.random() < 0.08 else 0.0
                elif feat == "url.tld_suspicious":
                    val = 1.0 if random.random() < 0.45 else 0.0
                elif feat == "url.keyword_count":
                    val = random.randint(1, 4)
                elif feat == "domain.length":
                    val = random.randint(15, 45)
                elif feat == "domain.entropy":
                    val = random.uniform(3.4, 4.5)
                elif feat == "domain.hyphen_count":
                    val = random.randint(1, 5)
                elif feat == "domain.digit_ratio":
                    val = random.uniform(0.05, 0.3)
                elif feat == "domain.brand_impersonation":
                    val = 1.0 if random.random() < 0.40 else 0.0
                elif feat == "domain.typosquatting":
                    val = 1.0 if random.random() < 0.35 else 0.0
                elif feat == "dns.starts_with_digit":
                    val = 1.0 if random.random() < 0.20 else 0.0
                elif feat == "dns.excessive_hyphens":
                    val = 1.0 if random.random() < 0.25 else 0.0
                elif feat == "dns.free_dns_provider":
                    val = 1.0 if random.random() < 0.30 else 0.0
                elif feat == "dns.short_sld":
                    val = 1.0 if random.random() < 0.15 else 0.0
                elif feat == "dns.numeric_heavy":
                    val = 1.0 if random.random() < 0.20 else 0.0
                elif feat == "ssl.is_https":
                    val = 1.0 if random.random() < 0.35 else 0.0 # phishing often lacks HTTPS or has low-grade SSL
                elif feat == "ssl.non_standard_port":
                    val = 1.0 if random.random() < 0.05 else 0.0
            else:
                # Benign distribution
                if feat == "url.length":
                    val = random.randint(12, 45)
                elif feat == "url.entropy":
                    val = random.uniform(1.8, 3.2)
                elif feat == "url.digit_ratio":
                    val = random.uniform(0.0, 0.08)
                elif feat == "url.symbol_count":
                    val = random.randint(0, 2)
                elif feat == "url.subdomain_depth":
                    val = random.randint(0, 2)
                elif feat == "url.is_ip":
                    val = 0.0
                elif feat == "url.has_port":
                    val = 0.0
                elif feat == "url.tld_suspicious":
                    val = 1.0 if random.random() < 0.02 else 0.0
                elif feat == "url.keyword_count":
                    val = 0.0
                elif feat == "domain.length":
                    val = random.randint(5, 15)
                elif feat == "domain.entropy":
                    val = random.uniform(1.5, 3.0)
                elif feat == "domain.hyphen_count":
                    val = 1.0 if random.random() < 0.05 else 0.0
                elif feat == "domain.digit_ratio":
                    val = 0.0
                elif feat == "domain.brand_impersonation":
                    val = 0.0
                elif feat == "domain.typosquatting":
                    val = 0.0
                elif feat == "dns.starts_with_digit":
                    val = 0.0
                elif feat == "dns.excessive_hyphens":
                    val = 0.0
                elif feat == "dns.free_dns_provider":
                    val = 0.0
                elif feat == "dns.short_sld":
                    val = 1.0 if random.random() < 0.02 else 0.0
                elif feat == "dns.numeric_heavy":
                    val = 0.0
                elif feat == "ssl.is_https":
                    val = 1.0 if random.random() < 0.95 else 0.0 # benign mostly uses HTTPS
                elif feat == "ssl.non_standard_port":
                    val = 0.0
            
            X_vec = float(val)
            vec.append(X_vec)
            
        X.append(vec)
        y.append(is_phishing)
        
    return np.array(X), np.array(y)

def main():
    print("Generating synthetic datasets...")
    X, y = generate_synthetic_data(2500)
    
    print(f"Training Logistic Regression baseline on {X.shape[0]} samples...")
    # Initialize and fit scikit-learn model
    lr_model = LogisticRegression(max_iter=500, random_state=42)
    lr_model.fit(X, y)
    
    # Simple check on training accuracy
    train_acc = lr_model.score(X, y)
    print(f"Training Accuracy: {train_acc * 100:.2f}%")
    
    # Save via ModelStore
    save_path = ModelStore.save(lr_model)
    print(f"Successfully saved baseline model file to {save_path}")

if __name__ == "__main__":
    main()
