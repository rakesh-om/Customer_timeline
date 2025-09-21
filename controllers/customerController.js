// /controllers/customerController.js
import axios from "axios";
import { logger } from "../utils/logger.js";
import dotenv from "dotenv";
import ExcelJS from "exceljs";

dotenv.config();
console.log("🚀 ~ process.env.SHOPIFY_ACCESS_TOKEN:", process.env.SHOPIFY_ACCESS_TOKEN)

const shopify = axios.create({
  baseURL: `https://${process.env.SHOPIFY_STORE_DOMAIN}/admin/api/2025-04`,
  headers: {
    "X-Shopify-Access-Token": process.env.SHOPIFY_ACCESS_TOKEN,
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

export const exportCustomers = async (req, res) => {
  try {
    let customers = [];
    let pageInfo = null;
    let hasNextPage = true;

    // ---- Paginated fetch ----
    while (hasNextPage) {
      const url = pageInfo
        ? `/customers.json?limit=250&page_info=${pageInfo}`
        : `/customers.json?limit=250`;

      const response = await shopify.get(url);
      const data = response.data.customers || [];
      customers = customers.concat(data);

      const linkHeader = response.headers["link"];
      if (linkHeader) {
        const nextLink = linkHeader.split(",").find(s => s.includes('rel="next"'));
        if (nextLink) {
          const match = nextLink.match(/page_info=([^&>]+)/);
          pageInfo = match ? match[1] : null;
          hasNextPage = !!pageInfo;
        } else {
          hasNextPage = false;
        }
      } else {
        hasNextPage = false;
      }

      await new Promise(resolve => setTimeout(resolve, 300));
    }

    logger.info(`✅ Total Customers fetched: ${customers.length}`);

    // ---- Prepare Excel ----
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Customers");

    sheet.columns = [
      { header: "Customer ID", key: "id", width: 20 },
      { header: "Name", key: "name", width: 25 },
      { header: "Email", key: "email", width: 30 },
      { header: "Applied (Signup Date)", key: "applied_date", width: 25 },
      { header: "Approved / Invite Sent Date", key: "approved_date", width: 25 },
      { header: "Accepted / Password Created", key: "accepted_status", width: 25 },
    ];

    customers.forEach(cust => {
      const fullName = `${cust.first_name || ""} ${cust.last_name || ""}`.trim();

      // Default values
      let approvedDate = "Not Approved";
      let acceptedStatus = "No";

      // Check if Wholesale tag exists → Approved + Invite Sent
      if (cust.tags && cust.tags.includes("Wholesale")) {
        approvedDate = cust.updated_at || cust.created_at;
      }

      // Check if account activated → Accepted
      if (cust.state === "enabled") {
        acceptedStatus = "Yes";
      }

      sheet.addRow({
        id: cust.id,
        name: fullName,
        email: cust.email,
        applied_date: cust.created_at,
        approved_date: approvedDate,
        accepted_status: acceptedStatus,
      });
    });

    const filePath = "/var/www/Rakesh/September/Customer_Acccount_Details/exports/customers.xlsx";
    await workbook.xlsx.writeFile(filePath);

    res.json({
      success: true,
      message: `✅ Customers exported successfully`,
      filePath,
    });
  } catch (error) {
    logger.error(
      `❌ Error exporting customers: ${error.response?.data?.errors || error.message}`
    );
    res.status(500).json({ error: "Failed to export customers" });
  }
};
