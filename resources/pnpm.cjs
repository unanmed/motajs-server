#!/usr/bin/env node
const { fork } = require('child_process');
const { resolve } = require('path');

const args = process.argv.slice(2);

// pnpm.cjs 路径（这里要保证在打包后路径正确，建议用 require.resolve）
const pnpmPath = resolve(__dirname, '../node_modules/pnpm/bin/pnpm.cjs');

const child = fork(pnpmPath, args, {
    cwd: process.cwd(),
    stdio: 'inherit',
    shell: true
});

child.on('close', code => process.exit(code));
child.on('error', err => {
    console.error('Failed to run pnpm:', err);
    process.exit(1);
});
