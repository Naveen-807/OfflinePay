#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Colors
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const RESET = '\x1b[0m';

console.log(`
╔════════════════════════════════════════╗
║    KRED Project Setup Verification    ║
╚════════════════════════════════════════╝
`);

const checks = [];

// Check function
function check(name, test) {
    try {
        const result = test();
        if (result) {
            console.log(`${GREEN}✅${RESET} ${name}`);
            checks.push({ name, status: 'pass' });
            return true;
        } else {
            console.log(`${RED}❌${RESET} ${name}`);
            checks.push({ name, status: 'fail' });
            return false;
        }
    } catch (error) {
        console.log(`${RED}❌${RESET} ${name} - ${error.message}`);
        checks.push({ name, status: 'error', error: error.message });
        return false;
    }
}

// Directory structure checks
console.log('\n📂 Checking Directory Structure...\n');

check('Project root exists', () => fs.existsSync('./package.json'));
check('Smart contracts directory', () => fs.existsSync('./packages/contracts'));
check('Backend directory', () => fs.existsSync('./apps/backend'));
check('SMS handler app directory', () => fs.existsSync('./apps/sms-handler-app'));
check('AI agent directory', () => fs.existsSync('./ai-agent'));
check('Scripts directory', () => fs.existsSync('./scripts'));

// File checks
console.log('\n📄 Checking Essential Files...\n');

check('Smart contract: ProofOfCommerceSBT', () => 
    fs.existsSync('./packages/contracts/contracts/ProofOfCommerceSBT.sol'));
check('Smart contract: KredOtpHelper', () => 
    fs.existsSync('./packages/contracts/contracts/KredOtpHelper.sol'));
check('Backend server', () => 
    fs.existsSync('./apps/backend/src/index.ts'));
check('User model', () => 
    fs.existsSync('./apps/backend/src/db/models/User.ts'));
check('SMS controller', () => 
    fs.existsSync('./apps/backend/src/controllers/sms.controller.ts'));
check('PKP service', () => 
    fs.existsSync('./apps/backend/src/services/pkp.service.ts'));
check('Payment service', () => 
    fs.existsSync('./apps/backend/src/services/payment.service.ts'));
check('AI agent', () => 
    fs.existsSync('./ai-agent/agent.py'));
check('Demo script', () => 
    fs.existsSync('./scripts/demo.ts'));

// Configuration checks
console.log('\n⚙️  Checking Configuration...\n');

check('Root package.json', () => {
    const pkg = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
    return pkg.name === 'kred';
});

check('Backend package.json', () => 
    fs.existsSync('./apps/backend/package.json'));

check('Backend TypeScript config', () => 
    fs.existsSync('./apps/backend/tsconfig.json'));

check('Environment examples exist', () => {
    return fs.existsSync('./packages/contracts/.env.example') &&
           fs.existsSync('./apps/backend/.env.example') &&
           fs.existsSync('./ai-agent/.env.example');
});

// Dependencies check
console.log('\n📦 Checking Dependencies...\n');

check('Node.js installed', () => {
    try {
        execSync('node --version', { stdio: 'pipe' });
        return true;
    } catch {
        return false;
    }
});

check('npm installed', () => {
    try {
        execSync('npm --version', { stdio: 'pipe' });
        return true;
    } catch {
        return false;
    }
});

check('Python installed (for AI agent)', () => {
    try {
        execSync('python3 --version', { stdio: 'pipe' });
        return true;
    } catch {
        console.log(`  ${YELLOW}⚠️  Optional: Python needed for AI agent${RESET}`);
        return false;
    }
});

// Service readiness
console.log('\n🚀 Service Readiness...\n');

check('Setup scripts executable', () => {
    const scripts = ['./setup.sh', './start.sh'];
    return scripts.every(script => {
        if (!fs.existsSync(script)) return false;
        try {
            fs.accessSync(script, fs.constants.X_OK);
            return true;
        } catch {
            // Try to make executable
            try {
                execSync(`chmod +x ${script}`, { stdio: 'pipe' });
                return true;
            } catch {
                return false;
            }
        }
    });
});

check('MongoDB data directory ready', () => {
    const dataDir = './data/mongodb';
    if (!fs.existsSync('./data')) {
        fs.mkdirSync('./data');
    }
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
    return fs.existsSync(dataDir);
});

// Summary
console.log('\n' + '═'.repeat(44));
console.log('📊 VERIFICATION SUMMARY');
console.log('═'.repeat(44) + '\n');

const passed = checks.filter(c => c.status === 'pass').length;
const failed = checks.filter(c => c.status === 'fail').length;
const errors = checks.filter(c => c.status === 'error').length;

console.log(`  Total checks: ${checks.length}`);
console.log(`  ${GREEN}Passed: ${passed}${RESET}`);
if (failed > 0) console.log(`  ${RED}Failed: ${failed}${RESET}`);
if (errors > 0) console.log(`  ${RED}Errors: ${errors}${RESET}`);

const successRate = Math.round((passed / checks.length) * 100);
console.log(`\n  Success rate: ${successRate}%`);

if (successRate === 100) {
    console.log(`\n${GREEN}✅ Project is fully set up and ready!${RESET}`);
    console.log('\nNext steps:');
    console.log('  1. Run: ./setup.sh (to install dependencies)');
    console.log('  2. Run: ./start.sh (to start all services)');
    console.log('  3. Test: cd scripts && npm run demo');
} else if (successRate >= 80) {
    console.log(`\n${YELLOW}⚠️  Project is mostly ready but has some issues.${RESET}`);
    console.log('\nRecommended actions:');
    console.log('  1. Run: ./setup.sh (to fix missing dependencies)');
    console.log('  2. Check failed items above');
} else {
    console.log(`\n${RED}❌ Project setup incomplete.${RESET}`);
    console.log('\nRequired actions:');
    console.log('  1. Ensure all files were created properly');
    console.log('  2. Run: ./setup.sh');
    console.log('  3. Re-run this verification');
}

console.log('\n');
