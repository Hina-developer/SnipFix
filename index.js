#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { analyzeCode } = require('./lib/analyzer');
const { refactorCode } = require('./lib/refactor');

const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: snipfix <file>");
  process.exit(1);
}

const code = fs.readFileSync(path.resolve(filePath), 'utf8');
const issues = analyzeCode(code);

if (!issues.length) {
  console.log("No repetitive patterns found!");
  process.exit(0);
}

console.log("Detected repetitive patterns:");
issues.forEach((i, idx) => console.log(`${idx+1}. ${i.type} "${i.name}"`));

const newCode = refactorCode(code, issues);
console.log("\nRefactored snippet:\n");
console.log(newCode);