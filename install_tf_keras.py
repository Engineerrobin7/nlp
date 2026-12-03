#!/usr/bin/env python
"""Install tf-keras for Transformers compatibility."""
import subprocess
import sys

result = subprocess.run([sys.executable, "-m", "pip", "install", "tf-keras"],
                       capture_output=True, text=True, timeout=300)
print("STDOUT:", result.stdout)
print("STDERR:", result.stderr)
print("Return code:", result.returncode)