#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log(`
╔══════════════════════════════════════╗
║        KRED Quick Start Setup        ║
╚══════════════════════════════════════╝
`);

async function runCommand(command, args, cwd = process.cwd()) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, { 
            cwd, 
            stdio: 'inherit',
            shell: true 
        });
        child.on('close', (code) => {
            if (code !== 0) {
                reject(new Error(`Command failed: ${command} ${args.join(' ')}`));
            } else {
                resolve();
            }
        });
    });
}

async function setup() {
    try {
        console.log('📦 Step 1: Installing backend dependencies...\n');
        await runCommand('npm', ['install'], path.join(__dirname, 'apps', 'backend'));
        
        console.log('\n✅ Dependencies installed!\n');
        
        // Create .env file if it doesn't exist
        const envPath = path.join(__dirname, 'apps', 'backend', '.env');
        if (!fs.existsSync(envPath)) {
            console.log('📝 Creating .env file...\n');
            const envContent = `NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/kred
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
DEPLOYER_PRIVATE_KEY=0x0000000000000000000000000000000000000000000000000000000000000001
SBT_CONTRACT_ADDRESS=0x0000000000000000000000000000000000000000
OTP_HELPER_CONTRACT_ADDRESS=0x0000000000000000000000000000000000000000
PYUSD_TOKEN_ADDRESS=0x0000000000000000000000000000000000000000`;
            fs.writeFileSync(envPath, envContent);
            console.log('✅ .env file created (demo mode)\n');
        }
        
        console.log('🚀 Starting backend server...\n');
        console.log('Server will start at http://localhost:3000\n');
        console.log('Press Ctrl+C to stop\n');
        
        await runCommand('npm', ['run', 'dev'], path.join(__dirname, 'apps', 'backend'));
        
    } catch (error) {
        console.error('❌ Setup failed:', error.message);
        process.exit(1);
    }
}

setup();
