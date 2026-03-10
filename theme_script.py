import os
import re

directories = [
    r'f:\Work\catalog-dev\src\app\dashboard',
    r'f:\Work\catalog-dev\src\app\dashboard\components'
]

replacements = [
    (r'bg-\[\#0B0F19\]', 'bg-slate-50 dark:bg-[#0B0F19]'),
    (r'bg-\[\#131B2F\]', 'bg-white dark:bg-[#131B2F]'),
    (r'bg-\[\#1A233A\]', 'bg-slate-50 dark:bg-[#1A233A]'),
    (r'bg-\[\#020817\]', 'bg-white dark:bg-[#020817]'),
    
    (r'text-white', 'text-slate-900 dark:text-white'),
    (r'text-slate-200', 'text-slate-800 dark:text-slate-200'),
    (r'text-slate-300', 'text-slate-700 dark:text-slate-300'),
    (r'text-slate-400', 'text-slate-500 dark:text-slate-400'),
    
    (r'border-white/5', 'border-slate-200 dark:border-white/5'),
    (r'border-white/10', 'border-slate-300 dark:border-white/10'),
    (r'border-white/20', 'border-slate-400 dark:border-white/20'),
    
    (r'bg-white/5', 'bg-slate-100 dark:bg-white/5'),
    (r'bg-white/10', 'bg-slate-200 dark:bg-white/10'),
    (r'bg-white/20', 'bg-slate-300 dark:bg-white/20'),
    
    (r'bg-black/40', 'bg-white/80 dark:bg-black/40'),
    (r'bg-black/60', 'bg-white/90 dark:bg-black/60'),
    (r'bg-black/80', 'bg-white dark:bg-black/80'),
]

safe_text_replacements = [
    # Exclude text-white from gradient buttons/icons manually if needed, but the script will try its best
]

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    original = content
    
    for old, new in replacements:
        # Simplistic replacement. In a real app we might want more context but this is quick and dirty for Tailwind classes
        # Regex to avoid matching inside existing dark: classes or partial matches
        content = re.sub(rf'(?<!dark:){old}(?!\S)', new, content)

    # Some custom fixes for specific gradients or buttons where text-white should STAY text-white
    # It's usually easier to just let the script run and manually fix the 10% outliers, but we can catch a few:
    content = content.replace('bg-gradient-to-r from-blue-600 to-indigo-600 text-slate-900 dark:text-white', 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white')
    content = content.replace('bg-gradient-to-tr from-blue-500 to-indigo-500 text-slate-900 dark:text-white', 'bg-gradient-to-tr from-blue-500 to-indigo-500 text-white')
    content = content.replace('bg-primary text-slate-900 dark:text-white', 'bg-primary text-white')
    content = content.replace('bg-red-500 text-slate-900 dark:text-white', 'bg-red-500 text-white')

    if original != content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Updated {filepath}")

for d in directories:
    for filename in os.listdir(d):
        if filename.endswith('.tsx') or filename.endswith('.ts'):
            process_file(os.path.join(d, filename))

print("Done")
