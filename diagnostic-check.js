#!/usr/bin/env node

/**
 * 🔍 سكريبت الفحص التشخيصي الشامل
 * يفحص المشروع ويعطي تقرير مفصل بالمشاكل
 * 
 * الاستخدام:
 * node scripts/diagnostic-check.js
 */

const fs = require('fs');
const path = require('path');

// الألوان للطباعة في Terminal
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

// نتائج الفحص
const results = {
  critical: [],
  high: [],
  medium: [],
  low: [],
  info: []
};

// إحصائيات
let stats = {
  totalFiles: 0,
  scannedFiles: 0,
  criticalIssues: 0,
  highIssues: 0,
  mediumIssues: 0,
  lowIssues: 0
};

/**
 * قراءة ملف بشكل آمن
 */
function readFileSafe(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    return null;
  }
}

/**
 * البحث عن الملفات بشكل متكرر
 */
function findFiles(dir, pattern, exclude = []) {
  let files = [];
  
  try {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      
      // تجاهل المجلدات المستثناة
      if (exclude.some(ex => fullPath.includes(ex))) {
        continue;
      }
      
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        files = files.concat(findFiles(fullPath, pattern, exclude));
      } else if (pattern.test(item)) {
        files.push(fullPath);
      }
    }
  } catch (error) {
    // تجاهل الأخطاء
  }
  
  return files;
}

/**
 * 1. فحص استخدام 'use client' غير الضروري
 */
function checkUnnecessaryUseClient() {
  console.log(`${colors.cyan}🔍 فحص استخدام 'use client' غير الضروري...${colors.reset}`);
  
  const pageFiles = findFiles(
    'src/app',
    /page\.tsx?$/,
    ['node_modules', '.next', 'dist']
  );
  
  stats.totalFiles += pageFiles.length;
  
  pageFiles.forEach(file => {
    stats.scannedFiles++;
    const content = readFileSafe(file);
    if (!content) return;
    
    const hasUseClient = content.includes("'use client'") || content.includes('"use client"');
    const hasUseState = content.includes('useState');
    const hasUseEffect = content.includes('useEffect');
    const hasFetch = content.includes('fetch(');
    
    if (hasUseClient && hasFetch && !hasUseState && !hasUseEffect) {
      results.critical.push({
        file: file,
        issue: "استخدام 'use client' غير ضروري - يمكن تحويلها إلى Server Component",
        fix: "احذف 'use client' واستخدم async/await مباشرة",
        priority: '🔴 CRITICAL'
      });
      stats.criticalIssues++;
    }
  });
}

/**
 * 2. فحص fetch بدون AbortController
 */
function checkFetchWithoutAbort() {
  console.log(`${colors.cyan}🔍 فحص fetch بدون AbortController...${colors.reset}`);
  
  const files = findFiles(
    'src',
    /\.(tsx?|jsx?)$/,
    ['node_modules', '.next', 'dist']
  );
  
  files.forEach(file => {
    const content = readFileSafe(file);
    if (!content) return;
    
    // البحث عن useEffect مع fetch
    const useEffectMatches = content.match(/useEffect\s*\([^)]*\{[\s\S]*?\}\s*,/g);
    
    if (useEffectMatches) {
      useEffectMatches.forEach(match => {
        const hasFetch = match.includes('fetch(');
        const hasAbortController = match.includes('AbortController');
        const hasCleanup = match.includes('return () =>') || match.includes('return()=>');
        
        if (hasFetch && !hasAbortController) {
          results.critical.push({
            file: file,
            issue: 'fetch داخل useEffect بدون AbortController - Memory Leak محتمل',
            fix: 'أضف AbortController وreturn cleanup function',
            priority: '🔴 CRITICAL'
          });
          stats.criticalIssues++;
        }
      });
    }
  });
}

/**
 * 3. فحص localStorage للـ tokens
 */
function checkLocalStorageTokens() {
  console.log(`${colors.cyan}🔍 فحص localStorage للـ tokens...${colors.reset}`);
  
  const files = findFiles(
    'src',
    /\.(tsx?|jsx?)$/,
    ['node_modules', '.next', 'dist']
  );
  
  files.forEach(file => {
    const content = readFileSafe(file);
    if (!content) return;
    
    const hasLocalStorage = content.includes('localStorage');
    const hasToken = content.match(/token|auth|jwt|session/i);
    
    if (hasLocalStorage && hasToken) {
      results.critical.push({
        file: file,
        issue: 'تخزين tokens في localStorage - ثغرة أمنية XSS',
        fix: 'استخدم httpOnly cookies بدلاً من localStorage',
        priority: '🔴 CRITICAL'
      });
      stats.criticalIssues++;
    }
  });
}

/**
 * 4. فحص API routes بدون authentication
 */
function checkUnprotectedAPIRoutes() {
  console.log(`${colors.cyan}🔍 فحص API routes بدون authentication...${colors.reset}`);
  
  const apiFiles = findFiles(
    'src/app/api',
    /route\.tsx?$/,
    ['node_modules', '.next', 'dist']
  );
  
  apiFiles.forEach(file => {
    const content = readFileSafe(file);
    if (!content) return;
    
    const hasGET = content.includes('export async function GET');
    const hasPOST = content.includes('export async function POST');
    const hasPUT = content.includes('export async function PUT');
    const hasDELETE = content.includes('export async function DELETE');
    
    const hasAuth = content.includes('cookies()') || 
                    content.includes('getServerSession') ||
                    content.includes('verifyToken') ||
                    content.includes('auth');
    
    if ((hasGET || hasPOST || hasPUT || hasDELETE) && !hasAuth) {
      results.critical.push({
        file: file,
        issue: 'API route غير محمية - لا يوجد authentication',
        fix: 'أضف فحص authentication في بداية الـ handler',
        priority: '🔴 CRITICAL'
      });
      stats.criticalIssues++;
    }
  });
}

/**
 * 5. فحص استخدام <img> بدل next/image
 */
function checkImgTags() {
  console.log(`${colors.cyan}🔍 فحص استخدام <img> بدل next/image...${colors.reset}`);
  
  const files = findFiles(
    'src',
    /\.(tsx?|jsx?)$/,
    ['node_modules', '.next', 'dist']
  );
  
  files.forEach(file => {
    const content = readFileSafe(file);
    if (!content) return;
    
    const imgMatches = content.match(/<img[^>]*>/g);
    
    if (imgMatches) {
      results.high.push({
        file: file,
        issue: `وجدت ${imgMatches.length} استخدام لـ <img> بدل next/image`,
        fix: 'استبدل <img> بـ <Image from="next/image">',
        priority: '🟡 HIGH'
      });
      stats.highIssues++;
    }
  });
}

/**
 * 6. فحص Loading states المفقودة
 */
function checkMissingLoadingStates() {
  console.log(`${colors.cyan}🔍 فحص Loading states المفقودة...${colors.reset}`);
  
  const pageFiles = findFiles(
    'src/app',
    /page\.tsx?$/,
    ['node_modules', '.next', 'dist']
  );
  
  pageFiles.forEach(file => {
    const dir = path.dirname(file);
    const loadingFile = path.join(dir, 'loading.tsx');
    const loadingFileJs = path.join(dir, 'loading.jsx');
    
    if (!fs.existsSync(loadingFile) && !fs.existsSync(loadingFileJs)) {
      results.high.push({
        file: file,
        issue: 'loading.tsx مفقود',
        fix: 'أنشئ loading.tsx في نفس المجلد',
        priority: '🟡 HIGH'
      });
      stats.highIssues++;
    }
  });
}

/**
 * 7. فحص Memory Leaks الأخرى
 */
function checkMemoryLeaks() {
  console.log(`${colors.cyan}🔍 فحص Memory Leaks الأخرى...${colors.reset}`);
  
  const files = findFiles(
    'src',
    /\.(tsx?|jsx?)$/,
    ['node_modules', '.next', 'dist']
  );
  
  files.forEach(file => {
    const content = readFileSafe(file);
    if (!content) return;
    
    // فحص setInterval
    const intervalMatches = content.match(/setInterval\s*\(/g);
    if (intervalMatches) {
      const hasClearInterval = content.includes('clearInterval');
      if (!hasClearInterval) {
        results.high.push({
          file: file,
          issue: 'setInterval بدون clearInterval - Memory Leak',
          fix: 'أضف clearInterval في cleanup function',
          priority: '🟡 HIGH'
        });
        stats.highIssues++;
      }
    }
    
    // فحص addEventListener
    const eventListenerMatches = content.match(/addEventListener\s*\(/g);
    if (eventListenerMatches) {
      const hasRemoveEventListener = content.includes('removeEventListener');
      if (!hasRemoveEventListener) {
        results.high.push({
          file: file,
          issue: 'addEventListener بدون removeEventListener - Memory Leak',
          fix: 'أضف removeEventListener في cleanup function',
          priority: '🟡 HIGH'
        });
        stats.highIssues++;
      }
    }
  });
}

/**
 * 8. فحص Error boundaries المفقودة
 */
function checkMissingErrorBoundaries() {
  console.log(`${colors.cyan}🔍 فحص Error boundaries المفقودة...${colors.reset}`);
  
  const pageFiles = findFiles(
    'src/app',
    /page\.tsx?$/,
    ['node_modules', '.next', 'dist']
  );
  
  pageFiles.forEach(file => {
    const dir = path.dirname(file);
    const errorFile = path.join(dir, 'error.tsx');
    const errorFileJs = path.join(dir, 'error.jsx');
    
    if (!fs.existsSync(errorFile) && !fs.existsSync(errorFileJs)) {
      results.medium.push({
        file: file,
        issue: 'error.tsx مفقود',
        fix: 'أنشئ error.tsx في نفس المجلد',
        priority: '🔵 MEDIUM'
      });
      stats.mediumIssues++;
    }
  });
}

/**
 * طباعة التقرير
 */
function printReport() {
  console.log('\n' + '='.repeat(80));
  console.log(`${colors.magenta}📊 تقرير الفحص التشخيصي${colors.reset}`);
  console.log('='.repeat(80) + '\n');
  
  console.log(`${colors.cyan}📁 الملفات:${colors.reset}`);
  console.log(`   - إجمالي الملفات: ${stats.totalFiles}`);
  console.log(`   - الملفات المفحوصة: ${stats.scannedFiles}`);
  console.log('');
  
  console.log(`${colors.cyan}🐛 المشاكل المكتشفة:${colors.reset}`);
  console.log(`   ${colors.red}🔴 حرجة: ${stats.criticalIssues}${colors.reset}`);
  console.log(`   ${colors.yellow}🟡 عالية: ${stats.highIssues}${colors.reset}`);
  console.log(`   ${colors.blue}🔵 متوسطة: ${stats.mediumIssues}${colors.reset}`);
  console.log(`   ⚪ منخفضة: ${stats.lowIssues}`);
  console.log('\n' + '='.repeat(80) + '\n');
  
  // طباعة المشاكل الحرجة
  if (results.critical.length > 0) {
    console.log(`${colors.red}🔴 المشاكل الحرجة (يجب إصلاحها فوراً):${colors.reset}\n`);
    results.critical.forEach((issue, index) => {
      console.log(`${index + 1}. ${issue.priority}`);
      console.log(`   📄 الملف: ${issue.file}`);
      console.log(`   ⚠️  المشكلة: ${issue.issue}`);
      console.log(`   ✅ الحل: ${issue.fix}`);
      console.log('');
    });
  }
  
  // طباعة المشاكل العالية
  if (results.high.length > 0) {
    console.log(`${colors.yellow}🟡 المشاكل العالية (هذا الأسبوع):${colors.reset}\n`);
    results.high.forEach((issue, index) => {
      console.log(`${index + 1}. ${issue.priority}`);
      console.log(`   📄 الملف: ${issue.file}`);
      console.log(`   ⚠️  المشكلة: ${issue.issue}`);
      console.log(`   ✅ الحل: ${issue.fix}`);
      console.log('');
    });
  }
  
  // طباعة المشاكل المتوسطة
  if (results.medium.length > 0) {
    console.log(`${colors.blue}🔵 المشاكل المتوسطة (هذا الشهر):${colors.reset}\n`);
    results.medium.forEach((issue, index) => {
      console.log(`${index + 1}. ${issue.priority}`);
      console.log(`   📄 الملف: ${issue.file}`);
      console.log(`   ⚠️  المشكلة: ${issue.issue}`);
      console.log(`   ✅ الحل: ${issue.fix}`);
      console.log('');
    });
  }
  
  console.log('='.repeat(80));
  console.log(`${colors.green}✅ الفحص اكتمل!${colors.reset}`);
  console.log('='.repeat(80) + '\n');
  
  // توصيات
  if (stats.criticalIssues > 0) {
    console.log(`${colors.red}⚠️  لديك ${stats.criticalIssues} مشكلة حرجة - يجب إصلاحها فوراً!${colors.reset}`);
  }
  
  if (stats.criticalIssues === 0 && stats.highIssues === 0) {
    console.log(`${colors.green}🎉 مبروك! لا توجد مشاكل حرجة أو عالية.${colors.reset}`);
  }
  
  console.log('\n💡 للمساعدة في الإصلاح، راجع الملفات التالية:');
  console.log('   - FIXES_GUIDE.md');
  console.log('   - SECURITY_FIXES_APPLIED.md');
  console.log('   - TESTING_GUIDE.md\n');
}

/**
 * الدالة الرئيسية
 */
function main() {
  console.log(`${colors.magenta}🚀 بدء الفحص التشخيصي...${colors.reset}\n`);
  
  // التحقق من وجود المجلد src
  if (!fs.existsSync('src')) {
    console.error(`${colors.red}❌ خطأ: لم يتم العثور على مجلد src${colors.reset}`);
    console.log('تأكد من أنك في المجلد الجذر للمشروع');
    process.exit(1);
  }
  
  // تشغيل جميع الفحوصات
  checkUnnecessaryUseClient();
  checkFetchWithoutAbort();
  checkLocalStorageTokens();
  checkUnprotectedAPIRoutes();
  checkImgTags();
  checkMissingLoadingStates();
  checkMemoryLeaks();
  checkMissingErrorBoundaries();
  
  // طباعة التقرير
  printReport();
}

// تشغيل السكريبت
main();