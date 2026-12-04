/**
 * Google Apps Script Backend (Code.gs / code.js)
 * C & Python Online Laboratory & Examination System
 * Hindustan Institute of Technology and Science (HITS)
 *
 * INSTRUCTIONS:
 * 1. Open your Google Sheet (e.g. "C_Python_Lab_Database").
 * 2. Go to Extensions > Apps Script.
 * 3. Delete any default code in Code.gs and paste this ENTIRE file.
 * 4. In the top toolbar, select "setupAllSheets" from the dropdown and click "Run".
 *    (Click "Review Permissions" > choose your Google account > "Advanced" > "Go to... (unsafe)" > "Allow").
 *    This will automatically generate all 10 sheet tabs with headers and default sample C & Python exercises!
 * 5. Click "Deploy" > "New deployment" > Select type: "Web app".
 *    - Description: "C & Python Lab API v1"
 *    - Execute as: "Me"
 *    - Who has access: "Anyone" (Critical for browser API calls)
 *    - Click "Deploy" and copy the Web App URL ending in /exec.
 */

// ============================================================================
// 1. DATABASE SETUP & INITIALIZATION (Run this function once)
// ============================================================================

function setupAllSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  const sheetDefinitions = [
    {
      name: "Faculty",
      headers: ["Email", "Name", "Department"],
      sample: [
        ["faculty@hindustanuniv.ac.in", "Dr. Faculty In-Charge", "Computer Applications"]
      ]
    },
    {
      name: "Students",
      headers: ["Email", "RegNo", "Name", "Department"],
      sample: [
        ["2411001@student.hindustanuniv.ac.in", "2411001", "Bala M", "BCA"],
        ["2411002@student.hindustanuniv.ac.in", "2411002", "Aravind K", "BCA"],
        ["2411003@student.hindustanuniv.ac.in", "2411003", "Praveen S", "MCA"]
      ]
    },
    {
      name: "Exercises",
      headers: [
        "Exercise ID", "Title", "Description", "Language", "Open Time", "Close Time",
        "Public Input", "Public Output", "Private Input", "Private Output",
        "Starter Code", "Category", "Difficulty", "Assessment Type"
      ],
      sample: [
        [
          "EX_C_1",
          "Read Two Numbers and Find Largest using if-else",
          "Write a C program to read two integers from standard input and print the larger value.",
          "c",
          "2026-01-01T00:00",
          "2027-12-31T23:59",
          "8 9",
          "9",
          "100 45",
          "100",
          "#include <stdio.h>\n\nint main() {\n    int a, b;\n    if (scanf(\"%d %d\", &a, &b) == 2) {\n        if (a > b) {\n            printf(\"%d\", a);\n        } else {\n            printf(\"%d\", b);\n        }\n    }\n    return 0;\n}",
          "Conditionals",
          "Easy",
          "LAB"
        ],
        [
          "EX_C_2",
          "Read an Integer and Check Even or Odd",
          "Write a C program that reads an integer and displays whether it is Even or Odd.",
          "c",
          "2026-01-01T00:00",
          "2027-12-31T23:59",
          "42",
          "Even",
          "17",
          "Odd",
          "#include <stdio.h>\n\nint main() {\n    int n;\n    scanf(\"%d\", &n);\n    if (n % 2 == 0) {\n        printf(\"Even\");\n    } else {\n        printf(\"Odd\");\n    }\n    return 0;\n}",
          "Arithmetic",
          "Easy",
          "LAB"
        ],
        [
          "EX_PY_1",
          "Python Program to Find Factorial of a Number",
          "Write a Python 3 program to read an integer and calculate its factorial.",
          "python",
          "2026-01-01T00:00",
          "2027-12-31T23:59",
          "5",
          "120",
          "6",
          "720",
          "import math\n\nn = int(input())\nprint(math.factorial(n))\n",
          "Math & Loops",
          "Easy",
          "LAB"
        ],
        [
          "EX_PY_2",
          "Python Program to Filter and Sum Even Numbers",
          "Read space-separated integers, filter even numbers, and print their sum.",
          "python",
          "2026-01-01T00:00",
          "2027-12-31T23:59",
          "1 2 3 4 5 6",
          "12",
          "10 20 30 1",
          "60",
          "nums = list(map(int, input().split()))\neven_sum = sum(x for x in nums if x % 2 == 0)\nprint(even_sum)\n",
          "Lists & Lambdas",
          "Medium",
          "LAB"
        ]
      ]
    },
    {
      name: "LoginAudit",
      headers: [
        "Timestamp", "Official Email", "Reg No", "Student Name",
        "Recorded Mail ID", "Device ID", "Other RegNos Used", "Multi-Student Status"
      ],
      sample: []
    },
    {
      name: "Submissions",
      headers: [
        "Timestamp", "Official Email", "Recorded Mail ID", "Reg No", "Student Name",
        "Exercise ID", "Exercise Title", "Language", "Status", "Score",
        "Device ID", "Multi-Student Flag", "Source Code", "Assessment Type"
      ],
      sample: []
    },
    {
      name: "Violations",
      headers: [
        "Timestamp", "Official Email", "Recorded Mail ID", "Reg No", "Student Name",
        "Exercise ID", "Violation Type", "Details", "Severity", "Device ID"
      ],
      sample: []
    },
    {
      name: "Evaluations",
      headers: [
        "Timestamp", "Official Email", "Recorded Mail ID", "Reg No", "Student Name",
        "Status", "Concept (5)", "Naming (1)", "Documentation (1)", "Output (3)",
        "Total Marks (10)", "Violations Count", "Device ID", "Multi-Student Flag",
        "Faculty Remarks", "Evaluated By", "Assessment Type", "Rubric Details JSON"
      ],
      sample: []
    },
    {
      name: "CoordinatorAuth",
      headers: [
        "Username", "PasswordHash", "OfficialEmail", "MustChangePassword",
        "OtpCode", "OtpExpiry", "UpdatedAt"
      ],
      sample: [
        // Default: coordinator / Admin@123 (SHA-256 hash of Admin@123)
        ["coordinator", "a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3", "coordinator@hindustanuniv.ac.in", "TRUE", "", "", new Date().toISOString()]
      ]
    },
    {
      name: "ExamConfig",
      headers: ["ConfigKey", "ConfigValue", "UpdatedBy", "UpdatedAt"],
      sample: [
        ["ESE_MODE", "FALSE", "System", new Date().toISOString()],
        ["ESE_TITLE", "C & Python Programming Laboratory Practical Examination", "System", new Date().toISOString()]
      ]
    },
    {
      name: "RubricTemplates",
      headers: ["AssessmentType", "CriterionId", "Label", "Description", "MaxMarks", "AutoRule", "DisplayOrder"],
      sample: [
        ["LAB", "CRIT_CONCEPT", "Algorithmic Concept", "Logic and correctness of implementation", 5, "CODE_IMPLEMENTATION", 1],
        ["LAB", "CRIT_NAMING", "Code Style & Naming", "Variable naming and structural cleanliness", 1, "CODE_IMPLEMENTATION", 2],
        ["LAB", "CRIT_DOC", "Comments & Documentation", "Clear comments and logic explanation", 1, "DOCUMENTATION", 3],
        ["LAB", "CRIT_OUTPUT", "Output & Test Accuracy", "Passes required test cases without specifier error", 3, "OUTPUT_TESTS", 4]
      ]
    }
  ];

  sheetDefinitions.forEach(def => {
    let sheet = ss.getSheetByName(def.name);
    if (!sheet) {
      sheet = ss.insertSheet(def.name);
    }
    
    // Check if headers exist
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(def.headers);
      
      // Style Header
      const headerRange = sheet.getRange(1, 1, 1, def.headers.length);
      headerRange.setBackground("#1e293b");
      headerRange.setFontColor("#ffffff");
      headerRange.setFontWeight("bold");
      headerRange.setHorizontalAlignment("center");
      sheet.setFrozenRows(1);
      
      // Force entire sheet to Plain Text format to prevent auto-formatting RegNos or dates
      sheet.getRange(1, 1, 1000, def.headers.length).setNumberFormat("@");
      
      // Insert samples if any
      if (def.sample && def.sample.length > 0) {
        def.sample.forEach(row => sheet.appendRow(row));
      }
    }
  });

  Logger.log("✅ All 10 sheets successfully initialized for C and Python Lab Portal!");
}


// ============================================================================
// 2. HTTP REQUEST HANDLERS (doGet & doPost)
// ============================================================================

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    let params = {};
    
    // Parse GET query parameters or POST form data
    if (e && e.parameter) {
      params = Object.assign({}, e.parameter);
    }
    
    // Parse JSON body if present
    if (e && e.postData && e.postData.contents) {
      try {
        const jsonBody = JSON.parse(e.postData.contents);
        params = Object.assign(params, jsonBody);
      } catch (err) {
        // Body was not JSON
      }
    }

    const action = params.action || 'ping';

    let result = { status: 'error', message: 'Unknown action: ' + action };

    switch (action) {
      case 'ping':
        result = { status: 'success', message: 'C & Python Lab Apps Script API is active!', timestamp: new Date().toISOString() };
        break;

      case 'setup':
        setupAllSheets();
        result = { status: 'success', message: 'All sheets initialized successfully!' };
        break;

      case 'saveSubmission':
        result = handleSaveSubmission(params);
        break;

      case 'saveEvaluation':
        result = handleSaveEvaluation(params);
        break;

      case 'logLogin':
        result = handleLogLogin(params);
        break;

      case 'logViolation':
        result = handleLogViolation(params);
        break;

      case 'getExercises':
        result = handleGetExercises(params);
        break;

      case 'saveExercise':
        result = handleSaveExercise(params);
        break;

      case 'getStudents':
        result = handleGetStudents();
        break;

      case 'getSubmissions':
        result = handleGetSubmissions(params);
        break;

      case 'getEvaluations':
        result = handleGetEvaluations(params);
        break;

      case 'coordinatorLogin':
        result = handleCoordinatorLogin(params);
        break;

      case 'coordinatorChangePassword':
        result = handleCoordinatorChangePassword(params);
        break;

      case 'coordinatorForgotOtp':
        result = handleCoordinatorForgotOtp(params);
        break;

      case 'coordinatorResetPassword':
        result = handleCoordinatorResetPassword(params);
        break;

      default:
        result = { status: 'error', message: `Action "${action}" is not recognized.` };
    }

    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: 'error',
      message: err.toString(),
      stack: err.stack
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}


// ============================================================================
// 3. ACTION IMPLEMENTATIONS
// ============================================================================

/**
 * Save Student Code Submission
 */
function handleSaveSubmission(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Submissions") || ss.insertSheet("Submissions");
  
  const timestamp = new Date().toISOString();
  const officialEmail = p.officialEmail || p.email || "";
  const recordedMail = p.recordedMail || p.gmail || officialEmail;
  const regNo = String(p.regNo || p.reg_no || "").trim().toUpperCase();
  const studentName = p.studentName || p.name || "";
  const exerciseId = p.exerciseId || p.ex_id || "";
  const exerciseTitle = p.exerciseTitle || p.title || "";
  const language = (p.language || p.lang || "c").toLowerCase();
  const status = p.status || "PASSED";
  const score = Number(p.score ?? 100);
  const deviceId = p.deviceId || "DEV-BROWSER";
  const multiStudentFlag = checkMultiStudentProxy(regNo, deviceId, recordedMail);
  const sourceCode = p.sourceCode || p.code || "";
  const assessmentType = p.assessmentType || "LAB";

  sheet.appendRow([
    timestamp, officialEmail, recordedMail, regNo, studentName,
    exerciseId, exerciseTitle, language, status, score,
    deviceId, multiStudentFlag, sourceCode, assessmentType
  ]);

  return {
    status: 'success',
    message: 'Submission saved successfully to Google Sheets!',
    regNo: regNo,
    multiStudentFlag: multiStudentFlag
  };
}

/**
 * Save / Update Faculty Evaluation & Rubric Marks
 */
function handleSaveEvaluation(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Evaluations") || ss.insertSheet("Evaluations");

  const timestamp = new Date().toISOString();
  const officialEmail = p.officialEmail || "";
  const recordedMail = p.recordedMail || officialEmail;
  const regNo = String(p.regNo || "").trim().toUpperCase();
  const studentName = p.studentName || "";
  const evalStatus = p.status || "EVALUATED_APPROVED";
  const concept = Number(p.concept || p.conceptMarks || 5);
  const naming = Number(p.naming || 1);
  const doc = Number(p.documentation || 1);
  const output = Number(p.output || 3);
  const total = Number(p.totalMarks || (concept + naming + doc + output));
  const violations = Number(p.violationsCount || 0);
  const deviceId = p.deviceId || "";
  const multiStudentFlag = p.multiStudentFlag || "CLEAR";
  const remarks = p.remarks || "Work Verified and Approved.";
  const evaluatedBy = p.evaluatedBy || "Faculty In-Charge";
  const assessmentType = p.assessmentType || "LAB";
  const rubricDetails = typeof p.rubricDetails === 'object' ? JSON.stringify(p.rubricDetails) : (p.rubricDetails || "{}");

  // Check if student already has a row in Evaluations, if so update it
  const data = sheet.getDataRange().getValues();
  let foundRow = -1;
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][3]).trim().toUpperCase() === regNo && String(data[i][16] || "LAB") === assessmentType) {
      foundRow = i + 1;
      break;
    }
  }

  const rowValues = [
    timestamp, officialEmail, recordedMail, regNo, studentName,
    evalStatus, concept, naming, doc, output,
    total, violations, deviceId, multiStudentFlag,
    remarks, evaluatedBy, assessmentType, rubricDetails
  ];

  if (foundRow > 0) {
    sheet.getRange(foundRow, 1, 1, rowValues.length).setValues([rowValues]);
    return { status: 'success', message: `Evaluation updated for student ${regNo}!` };
  } else {
    sheet.appendRow(rowValues);
    return { status: 'success', message: `Evaluation saved for student ${regNo}!` };
  }
}

/**
 * Log Student Login & Multi-Student Proxy Audit
 */
function handleLogLogin(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("LoginAudit") || ss.insertSheet("LoginAudit");

  const timestamp = new Date().toISOString();
  const officialEmail = p.officialEmail || p.email || "";
  const regNo = String(p.regNo || "").trim().toUpperCase();
  const studentName = p.studentName || p.name || "";
  const recordedMail = p.recordedMail || officialEmail;
  const deviceId = p.deviceId || "DEV-BROWSER";

  // Check if same device or recorded personal mail was used by other regNos
  const otherRegNos = findOtherRegNosSharingDevice(regNo, deviceId, recordedMail);
  const multiStatus = otherRegNos.length > 0 ? "FLAGGED: MULTI-STUDENT PROXY" : "CLEAR";

  sheet.appendRow([
    timestamp, officialEmail, regNo, studentName,
    recordedMail, deviceId, otherRegNos.join(", "), multiStatus
  ]);

  return {
    status: 'success',
    multiStudentStatus: multiStatus,
    otherRegNos: otherRegNos
  };
}

/**
 * Log Anti-Cheating Violations (Paste / Fullscreen exit)
 */
function handleLogViolation(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Violations") || ss.insertSheet("Violations");

  sheet.appendRow([
    new Date().toISOString(),
    p.officialEmail || "",
    p.recordedMail || "",
    String(p.regNo || "").toUpperCase(),
    p.studentName || "",
    p.exerciseId || "",
    p.violationType || "PASTE",
    p.details || "",
    p.severity || "high",
    p.deviceId || ""
  ]);

  return { status: 'success', message: 'Violation logged.' };
}

/**
 * Fetch Program List (Exercises)
 */
function handleGetExercises(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Exercises");
  if (!sheet) return { status: 'error', message: 'Exercises sheet not found.' };

  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return { status: 'success', exercises: [] };

  const headers = data[0];
  const list = [];
  const filterLang = (p.lang || p.language || '').toLowerCase();

  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const rowLang = String(row[3] || 'c').toLowerCase();
    if (filterLang && rowLang !== filterLang) continue;

    list.push({
      id: row[0],
      title: row[1],
      description: row[2],
      lang: rowLang,
      openTime: row[4],
      closeTime: row[5],
      sampleInput: row[6],
      expectedOutput: row[7],
      starterCode: row[10],
      category: row[11],
      difficulty: row[12],
      assessmentType: row[13] || 'LAB'
    });
  }

  return { status: 'success', count: list.length, exercises: list };
}

/**
 * Save or Add an Exercise to the Question Bank
 */
function handleSaveExercise(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Exercises") || ss.insertSheet("Exercises");

  const exId = p.id || p.exerciseId || ('EX_' + Date.now());
  const title = p.title || 'Untitled Exercise';
  const desc = p.description || '';
  const lang = (p.lang || p.language || 'c').toLowerCase();
  const openTime = p.openTime || new Date().toISOString();
  const closeTime = p.closeTime || '2027-12-31T23:59';
  const pubIn = p.sampleInput || p.publicInput || '';
  const pubOut = p.expectedOutput || p.publicOutput || '';
  const privIn = p.privateInput || '';
  const privOut = p.privateOutput || '';
  const starter = p.starterCode || '';
  const cat = p.category || 'General';
  const diff = p.difficulty || 'Easy';
  const type = p.assessmentType || 'LAB';

  const data = sheet.getDataRange().getValues();
  let existingRow = -1;
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(exId) || String(data[i][1]) === String(title)) {
      existingRow = i + 1;
      break;
    }
  }

  const row = [exId, title, desc, lang, openTime, closeTime, pubIn, pubOut, privIn, privOut, starter, cat, diff, type];

  if (existingRow > 0) {
    sheet.getRange(existingRow, 1, 1, row.length).setValues([row]);
    return { status: 'success', message: 'Exercise updated successfully!' };
  } else {
    sheet.appendRow(row);
    return { status: 'success', message: 'Exercise added successfully!' };
  }
}

/**
 * Fetch Students List
 */
function handleGetStudents() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Students");
  if (!sheet) return { status: 'error', message: 'Students sheet not found.' };

  const data = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < data.length; i++) {
    list.push({
      email: data[i][0],
      regNo: String(data[i][1]).trim().toUpperCase(),
      name: data[i][2],
      department: data[i][3]
    });
  }
  return { status: 'success', students: list };
}

/**
 * Helper to detect multi-student device or personal email reuse
 */
function findOtherRegNosSharingDevice(regNo, deviceId, recordedMail) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("LoginAudit");
  if (!sheet || sheet.getLastRow() <= 1) return [];

  const data = sheet.getDataRange().getValues();
  const others = new Set();

  for (let i = 1; i < data.length; i++) {
    const rowReg = String(data[i][2]).trim().toUpperCase();
    const rowMail = String(data[i][4]).trim().toLowerCase();
    const rowDev = String(data[i][5]).trim();

    if (rowReg && rowReg !== regNo) {
      if ((deviceId && rowDev === deviceId) || (recordedMail && rowMail && rowMail === recordedMail.toLowerCase())) {
        others.add(rowReg);
      }
    }
  }

  return Array.from(others);
}

function checkMultiStudentProxy(regNo, deviceId, recordedMail) {
  const others = findOtherRegNosSharingDevice(regNo, deviceId, recordedMail);
  if (others.length > 0) {
    return `FLAGGED: Shared device/mail with ${others.join(', ')}`;
  }
  return "CLEAR";
}

// ============================================================================
// 4. COORDINATOR AUTHENTICATION & PASSWORD RECOVERY
// ============================================================================

function hashPassword(pwd) {
  const rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, pwd, Utilities.Charset.UTF_8);
  let txtHash = "";
  for (let i = 0; i < rawHash.length; i++) {
    let hashVal = rawHash[i];
    if (hashVal < 0) hashVal += 256;
    let byteStr = hashVal.toString(16);
    if (byteStr.length === 1) byteStr = "0" + byteStr;
    txtHash += byteStr;
  }
  return txtHash;
}

function handleCoordinatorLogin(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("CoordinatorAuth");
  if (!sheet) return { status: 'error', message: 'CoordinatorAuth sheet missing.' };

  const username = String(p.username || '').trim();
  const password = String(p.password || '').trim();
  const inputHash = hashPassword(password);

  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).toLowerCase() === username.toLowerCase()) {
      const storedHash = String(data[i][1]);
      if (storedHash === inputHash) {
        return {
          status: 'success',
          username: data[i][0],
          officialEmail: data[i][2],
          mustChangePassword: String(data[i][3]).toUpperCase() === 'TRUE'
        };
      }
    }
  }
  return { status: 'error', message: 'Invalid Coordinator Username or Password.' };
}

function handleCoordinatorChangePassword(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("CoordinatorAuth");
  if (!sheet) return { status: 'error', message: 'CoordinatorAuth sheet missing.' };

  const username = String(p.username || '').trim();
  const newPassword = String(p.newPassword || '').trim();
  const officialEmail = String(p.officialEmail || '').trim();

  if (!newPassword || newPassword.length < 6) {
    return { status: 'error', message: 'Password must be at least 6 characters long.' };
  }

  const newHash = hashPassword(newPassword);
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).toLowerCase() === username.toLowerCase()) {
      sheet.getRange(i + 1, 2).setValue(newHash);
      if (officialEmail) sheet.getRange(i + 1, 3).setValue(officialEmail);
      sheet.getRange(i + 1, 4).setValue("FALSE");
      sheet.getRange(i + 1, 7).setValue(new Date().toISOString());
      return { status: 'success', message: 'Coordinator password updated successfully!' };
    }
  }

  return { status: 'error', message: 'Coordinator record not found.' };
}

function handleCoordinatorForgotOtp(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("CoordinatorAuth");
  if (!sheet) return { status: 'error', message: 'CoordinatorAuth sheet missing.' };

  const email = String(p.officialEmail || p.email || '').trim().toLowerCase();
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][2]).trim().toLowerCase() === email) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiry = Date.now() + (10 * 60 * 1000); // 10 minutes

      sheet.getRange(i + 1, 5).setValue(otp);
      sheet.getRange(i + 1, 6).setValue(expiry);

      try {
        MailApp.sendEmail({
          to: email,
          subject: "HITS Coordinator Portal - Password Reset OTP",
          htmlBody: `<h3>HITS Practical Laboratory Portal</h3><p>Your one-time password reset code is: <strong style="font-size:18px; color:#2563eb;">${otp}</strong></p><p>This OTP is valid for 10 minutes.</p>`
        });
      } catch (mailErr) {
        return { status: 'error', message: 'Failed to send OTP email: ' + mailErr.message };
      }

      return { status: 'success', message: `OTP sent to ${email} successfully.` };
    }
  }

  return { status: 'error', message: 'No coordinator registered with this email address.' };
}

function handleCoordinatorResetPassword(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("CoordinatorAuth");
  if (!sheet) return { status: 'error', message: 'CoordinatorAuth sheet missing.' };

  const email = String(p.officialEmail || p.email || '').trim().toLowerCase();
  const otp = String(p.otp || '').trim();
  const newPassword = String(p.newPassword || '').trim();

  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][2]).trim().toLowerCase() === email) {
      const storedOtp = String(data[i][4]);
      const expiry = Number(data[i][5]);

      if (storedOtp !== otp) {
        return { status: 'error', message: 'Invalid OTP code.' };
      }
      if (Date.now() > expiry) {
        return { status: 'error', message: 'OTP code has expired. Request a new code.' };
      }

      const newHash = hashPassword(newPassword);
      sheet.getRange(i + 1, 2).setValue(newHash);
      sheet.getRange(i + 1, 4).setValue("FALSE");
      sheet.getRange(i + 1, 5).setValue(""); // clear OTP
      sheet.getRange(i + 1, 7).setValue(new Date().toISOString());

      return { status: 'success', message: 'Password has been reset successfully. You can now login.' };
    }
  }

  return { status: 'error', message: 'Coordinator record not found.' };
}
