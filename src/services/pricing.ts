import axios from "axios";
import pRetry, { AbortError } from "p-retry";

const MARKUP = 1.1;
const TAX_RATE = 0.2;
const FAILURE_THRESHOLD = 40;
const TIMEOUT_MS = 1500;

async function fetchPricingCheck(): Promise<void> {
  const response = await axios.get(
    "https://www.randomnumberapi.com/api/v1.0/random?min=1&max=100&count=1",
    { timeout: TIMEOUT_MS }
  );

  const randomNumber: number = response.data[0];

  // simulate latency based on random number
  await new Promise((res) => setTimeout(res, randomNumber * 10));

  if (randomNumber < FAILURE_THRESHOLD) {
    // simulate a 429/5xx failure
    const error = new Error("Pricing service failed") as any;
    error.status = randomNumber < 20 ? 503 : 429;
    throw error;
  }
}

export async function computeFinalPrice(baseCost: number): Promise<number> {
  await pRetry(
    async (attemptNumber) => {
      console.log(`Pricing attempt ${attemptNumber}...`);
      try {
        await fetchPricingCheck();
      } catch (err: any) {
        // only retry on 429 or 5xx, abort on other errors
        if (err.status && err.status < 429) {
          throw new AbortError(err.message);
        }
        throw err;
      }
    },
    {
      retries: 4, // 4 retries = 5 attempts total
      minTimeout: 200,
      maxTimeout: 2000,
      randomize: true, // adds jitter automatically
      onFailedAttempt: (error) => {
        console.log(
          `Attempt ${error.attemptNumber} failed. ${error.retriesLeft} retries left.`
        );
      },
    }
  );

  const finalPrice = baseCost * MARKUP * (1 + TAX_RATE);
  return Math.round(finalPrice * 100) / 100;
}