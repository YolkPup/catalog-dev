const fs = require('fs')
const path = require('path')

const directories = [
    'f:\\Work\\catalog-dev\\src\\app\\dashboard',
    'f:\\Work\\catalog-dev\\src\\app\\dashboard\\components'
]

const replacements = [
    [/bg-\[\#0B0F19\]/g, 'bg-slate-50 dark:bg-[#0B0F19]'],
    [/bg-\[\#131B2F\]/g, 'bg-white dark:bg-[#131B2F]'],
    [/bg-\[\#1A233A\]/g, 'bg-slate-50 dark:bg-[#1A233A]'],
    [/bg-\[\#020817\]/g, 'bg-white dark:bg-[#020817]'],

    // We want to replace text-[color] unless it's already dark:text-[color]
    // A simple regex approach in JS:
    [/(?<!dark:)text-white/g, 'text-slate-900 dark:text-white'],
    [/(?<!dark:)text-slate-200/g, 'text-slate-800 dark:text-slate-200'],
    [/(?<!dark:)text-slate-300/g, 'text-slate-700 dark:text-slate-300'],
    [/(?<!dark:)text-slate-400/g, 'text-slate-600 dark:text-slate-400'],

    [/(?<!dark:)border-white\/5/g, 'border-slate-200 dark:border-white/5'],
    [/(?<!dark:)border-white\/10/g, 'border-slate-300 dark:border-white/10'],
    [/(?<!dark:)border-white\/20/g, 'border-slate-400 dark:border-white/20'],

    [/(?<!dark:)bg-white\/5/g, 'bg-slate-100 dark:bg-white/5'],
    [/(?<!dark:)bg-white\/10/g, 'bg-slate-200 dark:bg-white/10'],
    [/(?<!dark:)bg-white\/20/g, 'bg-slate-300 dark:bg-white/20'],

    [/(?<!dark:)bg-black\/40/g, 'bg-white/90 dark:bg-black/40'],
    [/(?<!dark:)bg-black\/60/g, 'bg-white/95 dark:bg-black/60'],
    [/(?<!dark:)bg-black\/80/g, 'bg-white dark:bg-black/80'],
]

const exclusionFixes = [
    ['bg-gradient-to-r from-blue-600 to-indigo-600 text-slate-900 dark:text-white', 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'],
    ['bg-gradient-to-tr from-blue-500 to-indigo-500 text-slate-900 dark:text-white', 'bg-gradient-to-tr from-blue-500 to-indigo-500 text-white'],
    ['bg-primary text-slate-900 dark:text-white', 'bg-primary text-white'],
    ['bg-red-500 text-slate-900 dark:text-white', 'bg-red-500 text-white']
]

function processFile(filepath) {
    let content = fs.readFileSync(filepath, 'utf8')
    let original = content

    for (const [regex, replacement] of replacements) {
        content = content.replace(regex, replacement)
    }

    for (const [oldStr, newStr] of exclusionFixes) {
        content = content.split(oldStr).join(newStr)
    }

    if (content !== original) {
        fs.writeFileSync(filepath, content, 'utf8')
        console.log(`Updated ${filepath}`)
    }
}

directories.forEach(dir => {
    if (fs.existsSync(dir)) {
        fs.readdirSync(dir).forEach(file => {
            if (file.endsWith('.tsx') || file.endsWith('.ts')) {
                // Ignore layout.tsx if you want or process manually
                processFile(path.join(dir, file))
            }
        })
    }
})

console.log('Done')
