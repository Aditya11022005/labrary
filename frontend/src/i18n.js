import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      appName: 'Labrary ERP',
      dashboard: 'Dashboard',
      books: 'Books',
      inventory: 'Inventory',
      procurement: 'Procurement',
      suppliers: 'Suppliers',
      members: 'Members',
      circulation: 'Circulation',
      ledger: 'Ledger Logs',
      sales: 'Sales & Quotes',
      reports: 'Reports',
      settings: 'Settings',
      logout: 'Logout',
      welcome: 'Welcome back',
      language: 'Language',
      theme: 'Theme',
      search: 'Search...',
      addBook: 'Add Book',
      issueBook: 'Issue Book',
      returnBook: 'Return Book',
      renew: 'Renew',
      reserve: 'Reserve Hold',
      fines: 'Fines',
      auditLogs: 'Audit Logs',
      recentActivities: 'Recent Activities',
      lowStockAlerts: 'Low Stock Alerts',
      overdueLoans: 'Overdue Books',
      status: {
        Available: 'Available',
        Issued: 'Issued',
        Reserved: 'Reserved',
        Lost: 'Lost',
        Damaged: 'Damaged',
        Repair: 'Repairing',
        Discarded: 'Discarded',
      },
      roles: {
        librarian: 'Librarian',
        staff: 'Staff Member',
        member: 'Library Member',
      },
    },
  },
  mr: {
    translation: {
      appName: 'लायब्ररी ERP',
      dashboard: 'डॅशबोर्ड',
      books: 'पुस्तके',
      inventory: 'इन्व्हेंटरी',
      procurement: 'खरेदी नोंद',
      suppliers: 'पुरवठादार',
      members: 'सदस्य',
      circulation: 'पुस्तके देवाणघेवाण',
      ledger: 'व्यवहार नोंदवही',
      sales: 'विक्री आणि दरपत्रक',
      reports: 'अहवाल',
      settings: 'सेटिंग्ज',
      logout: 'बाहेर पडा',
      welcome: 'पुन्हा स्वागत आहे',
      language: 'भाषा',
      theme: 'थीम',
      search: 'शोधा...',
      addBook: 'पुस्तक जोडा',
      issueBook: 'पुस्तक द्या',
      returnBook: 'पुस्तक परत घ्या',
      renew: 'नूतनीकरण',
      reserve: 'आरक्षित करा',
      fines: 'दंड',
      auditLogs: 'ऑडिट लॉग्स',
      recentActivities: 'अलीकडील क्रियाकलाप',
      lowStockAlerts: 'कमी साठा सूचना',
      overdueLoans: 'थकीत पुस्तके',
      status: {
        Available: 'उपलब्ध',
        Issued: 'दिलेले',
        Reserved: 'आरक्षित',
        Lost: 'हरवलेले',
        Damaged: 'खराब झालेले',
        Repair: 'दुरुस्तीसाठी',
        Discarded: 'रद्द केलेले',
      },
      roles: {
        librarian: 'मुख्य ग्रंथपाल',
        staff: 'कर्मचारी',
        member: 'सदस्य',
      },
    },
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  });

export default i18n;
