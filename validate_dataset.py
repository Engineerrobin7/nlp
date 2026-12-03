import json
import sys

# Add module path
sys.path.insert(0, r'C:\Users\ROBIN\OneDrive\Desktop\nlp')

from module_a_nlp.labels import get_category_ids

data = json.load(open('module_a_nlp/data/sample_threats.json', encoding='utf-8'))
print(f'Total samples: {len(data)}')
print()

# Category distribution
categories = {}
for item in data:
    cat = item.get('expected_category', 'MISSING')
    categories[cat] = categories.get(cat, 0) + 1

print('=== Category Distribution ===')
for cat, count in sorted(categories.items()):
    print(f'  {cat}: {count}')
print()

# Language distribution
languages = {}
for item in data:
    lang = item.get('language', 'MISSING')
    languages[lang] = languages.get(lang, 0) + 1

print('=== Language Distribution ===')
for lang, count in sorted(languages.items()):
    print(f'  {lang}: {count}')
print()

# Source type distribution
sources = {}
for item in data:
    src = item.get('source_type', 'MISSING')
    sources[src] = sources.get(src, 0) + 1

print('=== Source Type Distribution ===')
for src, count in sorted(sources.items()):
    print(f'  {src}: {count}')
print()

# Validate all categories exist in labels
valid_cats = set(get_category_ids())

errors = []
for i, item in enumerate(data):
    if 'id' not in item:
        errors.append(f'Item {i}: Missing id')
    if 'text' not in item:
        errors.append(f'Item {i}: Missing text')
    if 'language' not in item:
        errors.append(f'Item {i}: Missing language')
    if 'expected_category' not in item:
        errors.append(f'Item {i}: Missing expected_category')
    if 'source_type' not in item:
        errors.append(f'Item {i}: Missing source_type')
    if 'description' not in item:
        errors.append(f'Item {i}: Missing description')

    cat = item.get('expected_category')
    if cat not in valid_cats:
        errors.append(f'Item {i} ({item.get("id", "NO_ID")}): Invalid category "{cat}"')

print('=== Validation Errors ===')
if errors:
    for err in errors:
        print(f'  ERROR: {err}')
else:
    print('  No errors found!')