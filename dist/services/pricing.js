"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeFinalPrice = computeFinalPrice;
const axios_1 = __importDefault(require("axios"));
const p_retry_1 = __importStar(require("p-retry"));
const MARKUP = 1.1;
const TAX_RATE = 0.2;
const FAILURE_THRESHOLD = 40;
const TIMEOUT_MS = 1500;
async function fetchPricingCheck() {
    const response = await axios_1.default.get("https://www.randomnumberapi.com/api/v1.0/random?min=1&max=100&count=1", { timeout: TIMEOUT_MS });
    const randomNumber = response.data[0];
    // simulate latency based on random number
    await new Promise((res) => setTimeout(res, randomNumber * 10));
    if (randomNumber < FAILURE_THRESHOLD) {
        // simulate a 429/5xx failure
        const error = new Error("Pricing service failed");
        error.status = randomNumber < 20 ? 503 : 429;
        throw error;
    }
}
async function computeFinalPrice(baseCost) {
    await (0, p_retry_1.default)(async (attemptNumber) => {
        console.log(`Pricing attempt ${attemptNumber}...`);
        try {
            await fetchPricingCheck();
        }
        catch (err) {
            // only retry on 429 or 5xx, abort on other errors
            if (err.status && err.status < 429) {
                throw new p_retry_1.AbortError(err.message);
            }
            throw err;
        }
    }, {
        retries: 4, // 4 retries = 5 attempts total
        minTimeout: 200,
        maxTimeout: 2000,
        randomize: true, // adds jitter automatically
        onFailedAttempt: (error) => {
            console.log(`Attempt ${error.attemptNumber} failed. ${error.retriesLeft} retries left.`);
        },
    });
    const finalPrice = baseCost * MARKUP * (1 + TAX_RATE);
    return Math.round(finalPrice * 100) / 100;
}
