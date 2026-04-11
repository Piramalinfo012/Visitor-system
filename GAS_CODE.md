# Google Apps Script (GAS) Backend Code

To use this with the Visitor Management System, follow these steps:

1. Create a new Google Sheet.
2. Go to **Extensions > Apps Script**.
3. Paste the following code into the script editor.
4. Deploy as a **Web App**:
   - Click **Deploy > New deployment**.
   - Select **Web App**.
   - Set **Execute as** to "Me".
   - Set **Who has access** to "Anyone".
5. Copy the **Web App URL** and add it to your `.env` file as `VITE_GAS_API_URL`.

```javascript
/**
 * Google Apps Script for Visitor Management System
 * PIRAMAL PETROLEUM PVT. LTD
 */

const SHEET_NAME = "Visitors";

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      "ID", "Contact No", "Company", "Purpose", "Meeting Person", 
      "Remark", "Status", "Entry Time", "Exit Time", "Final Remark", "Photo URL"
    ]);
    sheet.getRange(1, 1, 1, 11).setFontWeight("bold").setBackground("#f3f4f6");
  }
}

function doGet(e) {
  const action = e.parameter.action;
  
  if (action === "getVisitors") {
    return getVisitors();
  }
  
  return ContentService.createTextOutput("Invalid Action").setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const action = data.action;
  
  if (action === "saveVisitor") {
    return saveVisitor(data);
  } else if (action === "markExit") {
    return markExit(data);
  }
  
  return ContentService.createTextOutput("Invalid Action").setMimeType(ContentService.MimeType.TEXT);
}

function getVisitors() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();
  const headers = data.shift();
  
  const visitors = data.map(row => {
    const obj = {};
    headers.forEach((header, i) => {
      const key = header.toLowerCase().replace(/ /g, "");
      // Map GAS headers to JS keys
      const keyMap = {
        "id": "id",
        "contactno": "contactNo",
        "company": "company",
        "purpose": "purpose",
        "meetingperson": "meetingPerson",
        "remark": "remark",
        "status": "status",
        "entrytime": "entryTime",
        "exittime": "exitTime",
        "finalremark": "finalRemark",
        "photourl": "photo"
      };
      obj[keyMap[key] || key] = row[i];
    });
    return obj;
  });
  
  return ContentService.createTextOutput(JSON.stringify(visitors))
    .setMimeType(ContentService.MimeType.JSON);
}

function saveVisitor(data) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const id = Utilities.getUuid();
  const entryTime = new Date().toISOString();
  
  sheet.appendRow([
    id,
    data.contactNo,
    data.company,
    data.purpose,
    data.meetingPerson,
    data.remark || "",
    "IN",
    entryTime,
    "",
    "",
    data.photo // Base64 string (Note: GAS has limits on cell size, consider Google Drive for large images)
  ]);
  
  const result = { id, status: "IN", entryTime };
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function markExit(data) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const values = sheet.getDataRange().getValues();
  const exitTime = new Date().toISOString();
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === data.id) {
      sheet.getRange(i + 1, 7).setValue("OUT");
      sheet.getRange(i + 1, 9).setValue(exitTime);
      sheet.getRange(i + 1, 10).setValue(data.finalRemark);
      
      return ContentService.createTextOutput(JSON.stringify({ success: true, exitTime }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  }
  
  throw new Error("Visitor not found");
}
```
