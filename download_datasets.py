#!/usr/bin/env python3
"""
Dataset Downloader for Neurons Threat Detection
Downloads and prepares datasets for training ML models
"""

import os
import json
import requests
import zipfile
import tarfile
import gzip
import shutil
from pathlib import Path
from tqdm import tqdm
import pandas as pd


DATA_DIR = Path(__file__).parent / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"

# Dataset URLs - using publicly available datasets
DATASETS = {
    # Email Phishing Datasets
    "spamassassin": {
        "url": "https://spamassassin.apache.org/old/publiccorpus/20030228_easy_ham.tar.bz2",
        "description": "SpamAssassin easy ham corpus (legitimate emails)",
        "type": "email_legitimate"
    },
    "spamassassin_spam": {
        "url": "https://spamassassin.apache.org/old/publiccorpus/20030228_spam.tar.bz2",
        "description": "SpamAssassin spam corpus",
        "type": "email_spam"
    },
    "enron_spam": {
        "url": "https://www.cs.cmu.edu/~enron/enron_spam_data.tar.gz",
        "description": "Enron spam dataset",
        "type": "email_mixed"
    },

    # SMS Phishing / Smishing
    "sms_spam_collection": {
        "url": "https://archive.ics.uci.edu/ml/machine-learning-databases/00228/smsspamcollection.zip",
        "description": "UCI SMS Spam Collection",
        "type": "sms_spam"
    },

    # Phishing URLs
    "phishtank": {
        "url": "https://data.phishtank.com/data/online-valid.csv",
        "description": "PhishTank verified phishing URLs",
        "type": "phishing_urls"
    },

    # Social Engineering / Scam messages
    "scam_messages": {
        "url": "https://raw.githubusercontent.com/krishnakumarsekar/SMSSpamDetection/master/SMSSpamCollection",
        "description": "SMS Spam/Scam dataset",
        "type": "scam_sms"
    }
}


def download_file(url: str, dest: Path, desc: str = ""):
    """Download a file with progress bar"""
    try:
        response = requests.get(url, stream=True, timeout=60)
        response.raise_for_status()

        total_size = int(response.headers.get('content-length', 0))

        with open(dest, 'wb') as f, tqdm(
            desc=desc,
            total=total_size,
            unit='B',
            unit_scale=True,
            unit_divisor=1024,
        ) as pbar:
            for chunk in response.iter_content(chunk_size=8192):
                if chunk:
                    f.write(chunk)
                    pbar.update(len(chunk))
        return True
    except Exception as e:
        print(f"Error downloading {url}: {e}")
        return False


def extract_archive(archive_path: Path, extract_to: Path):
    """Extract various archive formats"""
    try:
        if archive_path.suffix == '.zip':
            with zipfile.ZipFile(archive_path, 'r') as zf:
                zf.extractall(extract_to)
        elif archive_path.suffix in ['.tar', '.bz2', '.tar.bz2', '.tar.gz', '.tgz']:
            with tarfile.open(archive_path, 'r:*') as tf:
                tf.extractall(extract_to)
        elif archive_path.suffix == '.gz':
            with gzip.open(archive_path, 'rb') as f_in:
                out_path = extract_to / archive_path.stem
                with open(out_path, 'wb') as f_out:
                    shutil.copyfileobj(f_in, f_out)
        return True
    except Exception as e:
        print(f"Error extracting {archive_path}: {e}")
        return False


def process_sms_spam_collection(raw_path: Path, output_path: Path):
    """Process UCI SMS Spam Collection dataset"""
    try:
        # Read the tab-separated file
        df = pd.read_csv(raw_path, sep='\t', header=None, names=['label', 'message'])

        # Convert labels: ham -> legitimate, spam -> threat
        df['category'] = df['label'].map({'ham': 'legitimate', 'spam': 'phishing'})
        df['source_type'] = 'sms'
        df['severity'] = df['label'].map({'ham': 'info', 'spam': 'high'})

        # Save processed
        df[['message', 'category', 'source_type', 'severity']].to_csv(output_path, index=False)
        print(f"Processed SMS Spam Collection: {len(df)} samples")
        return df
    except Exception as e:
        print(f"Error processing SMS dataset: {e}")
        return None


def process_enron_emails(raw_dir: Path, output_path: Path):
    """Process Enron email dataset"""
    try:
        emails = []
        for root, dirs, files in os.walk(raw_dir):
            for file in files:
                if file.endswith('.txt'):
                    filepath = Path(root) / file
                    try:
                        with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                            content = f.read()

                        # Determine if spam/ham from directory structure
                        rel_path = filepath.relative_to(raw_dir)
                        is_spam = 'spam' in str(rel_path).lower()

                        emails.append({
                            'message': content[:5000],  # Truncate long emails
                            'category': 'phishing' if is_spam else 'legitimate',
                            'source_type': 'email',
                            'severity': 'high' if is_spam else 'info'
                        })
                    except Exception:
                        continue

        df = pd.DataFrame(emails)
        df.to_csv(output_path, index=False)
        print(f"Processed Enron emails: {len(df)} samples")
        return df
    except Exception as e:
        print(f"Error processing Enron dataset: {e}")
        return None


def create_synthetic_phishing_data(output_path: Path, n_samples: int = 1000):
    """Create synthetic phishing examples for training"""

    phishing_templates = [
        "Your {bank} account has been compromised. Click {link} to verify immediately.",
        "Urgent: Your {service} password expires today. Update now: {link}",
        "Security Alert: Suspicious login detected. Verify at {link}",
        "Congratulations! You've won {prize}. Claim at {link}",
        "Your package delivery failed. Reschedule: {link}",
        "Tax refund of {amount} pending. Claim here: {link}",
        "Your {service} account will be closed. Prevent closure: {link}",
        "Invoice #{num} attached. Payment due immediately: {link}",
        "Verify your identity for {service}: {link}",
        "Unusual activity on your account. Secure it now: {link}",
    ]

    legitimate_templates = [
        "Meeting scheduled for {time} tomorrow in {location}.",
        "Your order #{num} has shipped. Tracking: {link}",
        "Welcome to {service}! Your account is ready.",
        "Monthly statement for {month} is available.",
        "Team lunch on {day} at {time}. Please RSVP.",
        "Project update: {project} milestone reached.",
        "Your subscription to {service} renews on {date}.",
        "Reminder: Appointment with {person} on {date} at {time}.",
        "New feature released in {app}. Check it out!",
        "Weekly report for {week} attached.",
    ]

    banks = ["Chase", "Bank of America", "Wells Fargo", "Citibank", "HDFC", "ICICI", "SBI", "Axis Bank"]
    services = ["Amazon", "Netflix", "PayPal", "Google", "Microsoft", "Apple", "LinkedIn", "Facebook"]
    prizes = ["$1000 gift card", "iPhone 15", "laptop", "vacation package", "cash reward"]

    data = []

    # Generate phishing samples
    for _ in range(n_samples // 2):
        template = np.random.choice(phishing_templates)
        text = template.format(
            bank=np.random.choice(banks),
            service=np.random.choice(services),
            link=f"http://{np.random.choice(['bit.ly', 'tinyurl.com', 't.co', 'malicious-site'])}/{np.random.randint(1000,9999)}",
            prize=np.random.choice(prizes),
            amount=f"${np.random.randint(100,10000)}",
            num=np.random.randint(10000,99999)
        )
        data.append({
            'message': text,
            'category': 'phishing',
            'source_type': np.random.choice(['email', 'sms', 'whatsapp']),
            'severity': 'high'
        })

    # Generate legitimate samples
    for _ in range(n_samples // 2):
        template = np.random.choice(legitimate_templates)
        text = template.format(
            time=f"{np.random.randint(9,17)}:{np.random.choice(['00','30'])}",
            location=np.random.choice(["Conference Room A", "Zoom", "Office 101", "Cafeteria"]),
            num=np.random.randint(10000,99999),
            link=f"https://tracking.{np.random.choice(['fedex','ups','dhl','amazon'])}.com/{np.random.randint(100000,999999)}",
            service=np.random.choice(services),
            month=np.random.choice(["January", "February", "March", "April", "May", "June"]),
            day=np.random.choice(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]),
            project=np.random.choice(["Alpha", "Beta", "Gamma", "Delta"]),
            date=f"2024-{np.random.randint(1,12):02d}-{np.random.randint(1,28):02d}",
            person=np.random.choice(["John", "Sarah", "Mike", "Lisa", "David"]),
            app=np.random.choice(["Slack", "Teams", "Notion", "Jira"]),
            week=f"Week {np.random.randint(1,53)}"
        )
        data.append({
            'message': text,
            'category': 'legitimate',
            'source_type': np.random.choice(['email', 'sms', 'whatsapp']),
            'severity': 'info'
        })

    df = pd.DataFrame(data)
    df.to_csv(output_path, index=False)
    print(f"Created synthetic data: {len(df)} samples")
    return df


def create_deepfake_audio_labels(output_path: Path, n_samples: int = 500):
    """Create labels for deepfake audio detection training"""
    # This creates a metadata file - actual audio files would need to be sourced separately
    data = []

    # Real audio sources
    real_sources = [
        "librispeech", "voxceleb", "common_voice", "speechbrain", "mls"
    ]

    # Synthetic/Deepfake sources
    fake_sources = [
        "tts_models", "voice_cloning", "vits", "tortoise_tts", "bark", "elevenlabs"
    ]

    for source in real_sources:
        for i in range(n_samples // len(real_sources)):
            data.append({
                'file_path': f"real/{source}_{i}.wav",
                'label': 'real',
                'source': source,
                'duration': np.random.uniform(3, 15)
            })

    for source in fake_sources:
        for i in range(n_samples // len(fake_sources)):
            data.append({
                'file_path': f"fake/{source}_{i}.wav",
                'label': 'deepfake',
                'source': source,
                'duration': np.random.uniform(3, 15)
            })

    df = pd.DataFrame(data)
    df.to_csv(output_path, index=False)
    print(f"Created deepfake audio labels: {len(df)} entries")
    return df


def create_video_deepfake_labels(output_path: Path, n_samples: int = 500):
    """Create labels for deepfake video detection training"""
    data = []

    real_sources = ["faceforensics_real", "dfdc_real", "celebdf_real", "ffhq"]
    fake_sources = ["faceforensics_fake", "dfdc_fake", "celebdf_fake", "deepfakes", "faceswap"]

    for source in real_sources:
        for i in range(n_samples // len(real_sources)):
            data.append({
                'file_path': f"real/{source}_{i}.mp4",
                'label': 'real',
                'source': source,
                'duration': np.random.uniform(5, 30)
            })

    for source in fake_sources:
        for i in range(n_samples // len(fake_sources)):
            data.append({
                'file_path': f"fake/{source}_{i}.mp4",
                'label': 'deepfake',
                'source': source,
                'duration': np.random.uniform(5, 30)
            })

    df = pd.DataFrame(data)
    df.to_csv(output_path, index=False)
    print(f"Created deepfake video labels: {len(df)} entries")
    return df


def download_all_datasets():
    """Download all available datasets"""
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

    print("=" * 60)
    print("Neurons Threat Detection - Dataset Downloader")
    print("=" * 60)

    # 1. SMS Spam Collection (UCI)
    print("\n[1/6] Downloading SMS Spam Collection...")
    sms_zip = RAW_DIR / "smsspamcollection.zip"
    if download_file(DATASETS["sms_spam_collection"]["url"], sms_zip, "SMS Spam Collection"):
        extract_archive(sms_zip, RAW_DIR / "sms_spam")
        process_sms_spam_collection(
            RAW_DIR / "sms_spam" / "SMSSpamCollection",
            PROCESSED_DIR / "sms_spam_processed.csv"
        )

    # 2. Create synthetic phishing data
    print("\n[2/6] Creating synthetic phishing dataset...")
    create_synthetic_phishing_data(PROCESSED_DIR / "synthetic_phishing.csv", 2000)

    # 3. Create deepfake audio labels
    print("\n[3/6] Creating deepfake audio labels...")
    create_deepfake_audio_labels(PROCESSED_DIR / "deepfake_audio_labels.csv", 1000)

    # 4. Create deepfake video labels
    print("\n[4/6] Creating deepfake video labels...")
    create_video_deepfake_labels(PROCESSED_DIR / "deepfake_video_labels.csv", 1000)

    # 5. Create chat/scam message dataset
    print("\n[5/6] Creating chat scam dataset...")
    create_chat_scam_dataset(PROCESSED_DIR / "chat_scam_processed.csv", 2000)

    # 6. Create combined training dataset
    print("\n[6/6] Creating combined training dataset...")
    create_combined_training_set(PROCESSED_DIR)

    print("\n" + "=" * 60)
    print("Dataset preparation complete!")
    print(f"Processed datasets saved to: {PROCESSED_DIR}")
    print("=" * 60)


def create_chat_scam_dataset(output_path: Path, n_samples: int = 2000):
    """Create chat/scam message dataset"""

    scam_templates = [
        "Hey, I'm {name} from {bank}. Your account needs verification. Send OTP.",
        "Congratulations! You won {prize} in {company} lottery. Reply with bank details.",
        "URGENT: Your KYC is pending. Update now or account closes: {link}",
        "Hi, this is {name} from {govt}. You have a tax refund of {amount}. Share account info.",
        "Your {service} subscription renewed for {amount}. Cancel: {link}",
        "Package delivery failed. Pay {amount} for redelivery: {link}",
        "Investment opportunity: {roi}% returns in {days} days. Contact {number}",
        "Job offer: {salary}/month work from home. Send resume to {email}",
        "Your relative {name} is in trouble. Send {amount} immediately to {number}",
        "Free {product} giveaway! Just pay shipping {amount}: {link}",
    ]

    legitimate_templates = [
        "Hey, are we still meeting at {time}?",
        "Thanks for the update! Let me know if you need anything.",
        "Can you send me the {document} when you get a chance?",
        "Great meeting today. Action items attached.",
        "Happy birthday! Hope you have a great day.",
        "The {file} you requested is attached.",
        "Lunch at {place} today?",
        "Don't forget the deadline is {date}.",
        "Just confirming our call for {time} tomorrow.",
        "Here's the link you asked for: {link}",
    ]

    names = ["Rajesh", "Priya", "Amit", "Sunita", "Vikram", "Anjali", "Suresh", "Meera"]
    banks = ["HDFC", "ICICI", "SBI", "Axis", "Kotak", "PNB", "BOB", "Canara"]
    companies = ["Amazon", "Flipkart", "Google", "Microsoft", "Reliance", "Tata"]
    services = ["Netflix", "Spotify", "Prime", "Hotstar", "YouTube Premium"]
    govt = ["Income Tax Dept", "GST Dept", "Aadhaar Center", "Passport Office"]
    prizes = ["₹10,00,000", "iPhone 15", "Car", "Gold Coin", "Foreign Trip"]

    data = []

    # Scam messages
    for _ in range(n_samples // 2):
        template = np.random.choice(scam_templates)
        text = template.format(
            name=np.random.choice(names),
            bank=np.random.choice(banks),
            prize=np.random.choice(prizes),
            company=np.random.choice(companies),
            link=f"http://{np.random.choice(['bit.ly', 'tinyurl', 'scam-site'])}/{np.random.randint(1000,9999)}",
            amount=f"₹{np.random.randint(100,50000)}",
            service=np.random.choice(services),
            govt=np.random.choice(govt),
            roi=np.random.randint(10, 50),
            days=np.random.randint(7, 90),
            number=f"+91-9{np.random.randint(100000000, 999999999)}",
            salary=np.random.randint(20000, 100000),
            email=f"hr@{np.random.choice(['fake','scam','jobs'])}.com",
            product=np.random.choice(["iPhone", "Laptop", "Watch", "Headphones"]),
        )
        data.append({
            'message': text,
            'platform': np.random.choice(['whatsapp', 'telegram', 'sms']),
            'category': 'scam',
            'severity': 'high',
            'is_scam': True
        })

    # Legitimate messages
    for _ in range(n_samples // 2):
        template = np.random.choice(legitimate_templates)
        text = template.format(
            time=f"{np.random.randint(9,19)}:{np.random.choice(['00','30'])}",
            document=np.random.choice(["report", "invoice", "contract", "proposal"]),
            file=np.random.choice(["document", "image", "spreadsheet", "presentation"]),
            place=np.random.choice(["Cafeteria", "Subway", "Pizza Hut", "Home"]),
            date=f"2024-{np.random.randint(1,12):02d}-{np.random.randint(1,28):02d}",
            link=f"https://{np.random.choice(['drive.google','dropbox','onedrive'])}.com/{np.random.randint(100000,999999)}",
        )
        data.append({
            'message': text,
            'platform': np.random.choice(['whatsapp', 'telegram', 'sms']),
            'category': 'legitimate',
            'severity': 'info',
            'is_scam': False
        })

    df = pd.DataFrame(data)
    df.to_csv(output_path, index=False)
    print(f"Created chat scam dataset: {len(df)} samples")
    return df


def create_combined_training_set(processed_dir: Path):
    """Combine all datasets into a unified training set"""
    datasets = []

    # Load all processed datasets
    for csv_file in processed_dir.glob("*_processed.csv"):
        try:
            df = pd.read_csv(csv_file)
            datasets.append(df)
            print(f"  Loaded {csv_file.name}: {len(df)} samples")
        except Exception as e:
            print(f"  Error loading {csv_file.name}: {e}")

    if datasets:
        combined = pd.concat(datasets, ignore_index=True)

        # Shuffle
        combined = combined.sample(frac=1, random_state=42).reset_index(drop=True)

        # Split
        train_size = int(0.8 * len(combined))
        val_size = int(0.1 * len(combined))

        train_df = combined[:train_size]
        val_df = combined[train_size:train_size+val_size]
        test_df = combined[train_size+val_size:]

        train_df.to_csv(processed_dir / "train.csv", index=False)
        val_df.to_csv(processed_dir / "val.csv", index=False)
        test_df.to_csv(processed_dir / "test.csv", index=False)

        print(f"\nCombined dataset: {len(combined)} total samples")
        print(f"  Train: {len(train_df)}")
        print(f"  Val: {len(val_df)}")
        print(f"  Test: {len(test_df)}")


# Add numpy import at top
import numpy as np

if __name__ == "__main__":
    download_all_datasets()