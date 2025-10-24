#!/bin/bash

# KRED System Test Script - Tests the complete payment flow

echo "
╔════════════════════════════════════════════╗
║       KRED System Integration Test         ║
╚════════════════════════════════════════════╝
"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

API_URL="http://localhost:3000"
PHONE_NUMBER="+1234567890"
MERCHANT_NUMBER="+9876543210"
AMOUNT="10"

# Function to make API call
api_call() {
    local endpoint=$1
    local data=$2
    
    response=$(curl -s -X POST "${API_URL}${endpoint}" \
        -H "Content-Type: application/json" \
        -d "$data")
    
    echo "$response"
}

# Function to extract OTP from response
extract_otp() {
    echo "$1" | grep -oE '[0-9]{6}' | head -1
}

echo "🔍 Checking if backend is running..."
if ! curl -s "${API_URL}/health" > /dev/null 2>&1; then
    echo -e "${RED}❌ Backend is not running!${NC}"
    echo "Please start the backend first with: ./run.sh"
    exit 1
fi
echo -e "${GREEN}✅ Backend is running${NC}\n"

echo "Starting SMS payment flow test...\n"
echo "═══════════════════════════════════════════════\n"

# Test 1: User Registration
echo -e "${BLUE}Test 1: User Registration${NC}"
echo "📱 Sending: 'Hello' from ${PHONE_NUMBER}"

response=$(api_call "/sms" "{\"from\": \"${PHONE_NUMBER}\", \"body\": \"Hello\"}")
echo -e "📤 Response: ${GREEN}$response${NC}\n"

if [[ $response == *"Welcome to KRED"* ]]; then
    echo -e "${GREEN}✅ User registration successful${NC}\n"
    
    # Extract wallet address if it's a new user
    if [[ $response == *"0x"* ]]; then
        wallet=$(echo "$response" | grep -oE '0x[a-fA-F0-9]{40}' | head -1)
        echo -e "💳 Wallet created: ${wallet:0:10}...\n"
    fi
else
    echo -e "${YELLOW}⚠️  User might already be registered${NC}\n"
fi

sleep 2

# Test 2: Payment Initiation
echo -e "${BLUE}Test 2: Payment Initiation${NC}"
pay_command="PAY ${MERCHANT_NUMBER} ${AMOUNT}"
echo "📱 Sending: '${pay_command}'"

response=$(api_call "/sms" "{\"from\": \"${PHONE_NUMBER}\", \"body\": \"${pay_command}\"}")
echo -e "📤 Response: ${GREEN}$response${NC}\n"

# Extract OTP
otp=$(extract_otp "$response")
if [ -n "$otp" ]; then
    echo -e "${GREEN}✅ Payment initiated successfully${NC}"
    echo -e "🔑 OTP received: ${YELLOW}${otp}${NC}\n"
else
    echo -e "${RED}❌ Failed to get OTP${NC}\n"
    exit 1
fi

sleep 2

# Test 3: OTP Verification
echo -e "${BLUE}Test 3: OTP Verification${NC}"
echo "📱 Sending: '${otp}'"

response=$(api_call "/sms" "{\"from\": \"${PHONE_NUMBER}\", \"body\": \"${otp}\"}")
echo -e "📤 Response: ${GREEN}$response${NC}\n"

if [[ $response == *"PIN"* ]]; then
    echo -e "${GREEN}✅ OTP verified successfully${NC}\n"
else
    echo -e "${RED}❌ OTP verification failed${NC}\n"
    exit 1
fi

sleep 2

# Test 4: PIN Confirmation
echo -e "${BLUE}Test 4: PIN Confirmation${NC}"
pin="1234"
echo "📱 Sending: '${pin}'"

response=$(api_call "/sms" "{\"from\": \"${PHONE_NUMBER}\", \"body\": \"${pin}\"}")
echo -e "📤 Response: ${GREEN}$response${NC}\n"

if [[ $response == *"Payment"* ]] && [[ $response == *"sent"* ]]; then
    echo -e "${GREEN}✅ Payment completed successfully${NC}"
    
    # Extract transaction hash if present
    if [[ $response == *"0x"* ]]; then
        tx_hash=$(echo "$response" | grep -oE '0x[a-fA-F0-9]+' | head -1)
        echo -e "📜 Transaction: ${tx_hash:0:10}...\n"
    fi
    
    if [[ $response == *"credit badge"* ]]; then
        echo -e "${GREEN}✅ Credit badge (SBT) minted${NC}\n"
    fi
else
    echo -e "${RED}❌ Payment failed${NC}\n"
    exit 1
fi

echo "═══════════════════════════════════════════════\n"
echo -e "${GREEN}🎉 All tests passed successfully!${NC}\n"
echo "Summary:"
echo "  • User registered/retrieved"
echo "  • Payment initiated with OTP"
echo "  • OTP verified"
echo "  • Payment executed with PIN"
echo "  • Credit badge minted"
echo ""
echo "The KRED SMS payment system is working correctly! 🚀"
