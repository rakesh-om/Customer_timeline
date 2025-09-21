import fs from "fs";
import path from "path";

const logFile = path.join(process.cwd(), "customer.log");

export const logger = {
  info: (message) => {
    const logMessage = `[INFO] ${new Date().toISOString()} - ${message}\n`;
    fs.appendFileSync(logFile, logMessage);
    console.log(logMessage); // ✅ Console pe bhi print hoga
  },
  error: (message) => {
    const logMessage = `[ERROR] ${new Date().toISOString()} - ${message}\n`;
    fs.appendFileSync(logFile, logMessage);
    console.error(logMessage); // ✅ Console pe bhi print hoga
  },
};
