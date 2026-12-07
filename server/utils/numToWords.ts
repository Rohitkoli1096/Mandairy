// Indian Number to Words in English, Marathi, Hindi

const onesEn = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const tensEn = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function convertLessThanThousandEn(n: number): string {
  if (n === 0) return '';
  if (n < 20) return onesEn[n];
  if (n < 100) return tensEn[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + onesEn[n % 10] : '');
  return onesEn[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + convertLessThanThousandEn(n % 100) : '');
}

export function numberToWordsEnglish(num: number): string {
  if (num === 0) return 'Zero Rupees Only';
  
  let rupees = Math.floor(num);
  let paise = Math.round((num - rupees) * 100);

  let result = '';

  const crore = Math.floor(rupees / 10000000);
  rupees %= 10000000;

  const lakh = Math.floor(rupees / 100000);
  rupees %= 100000;

  const thousand = Math.floor(rupees / 1000);
  rupees %= 1000;

  const remainder = rupees;

  if (crore > 0) {
    result += convertLessThanThousandEn(crore) + ' Crore ';
  }
  if (lakh > 0) {
    result += convertLessThanThousandEn(lakh) + ' Lakh ';
  }
  if (thousand > 0) {
    result += convertLessThanThousandEn(thousand) + ' Thousand ';
  }
  if (remainder > 0) {
    result += convertLessThanThousandEn(remainder) + ' ';
  }

  result = result.trim() + ' Rupees';

  if (paise > 0) {
    result += ' and ' + convertLessThanThousandEn(paise) + ' Paise';
  }

  return result + ' Only';
}

const numWordsMarathi: { [key: number]: string } = {
  0: 'शून्य', 1: 'एक', 2: 'दोन', 3: 'तीन', 4: 'चार', 5: 'पाच', 6: 'सहा', 7: 'सात', 8: 'आठ', 9: 'नऊ', 10: 'दहा',
  11: 'अकरा', 12: 'बारा', 13: 'तेरा', 14: 'चौदा', 15: 'पंधरा', 16: 'सोळा', 17: 'सतरा', 18: 'अठरा', 19: 'एकोणीस', 20: 'वीस',
  21: 'एकवीस', 22: 'बावीस', 23: 'तेवीस', 24: 'चोवीस', 25: 'पंचवीस', 26: 'सव्वीस', 27: 'सत्तावीस', 28: 'अठ्ठावीस', 29: 'एकोणतीस', 30: 'तीस',
  31: 'एकतीस', 32: 'बत्तीस', 33: 'तेहतीस', 34: 'चौतीस', 35: 'पस्तीस', 36: 'छत्तीस', 37: 'सदतीस', 38: 'अडतीस', 39: 'एकेचाळीस', 40: 'चाळीस',
  41: 'एक्केचाळीस', 42: 'बेचाळीस', 43: 'त्रेचाळीस', 44: 'चव्वेचाळीस', 45: 'पंचेचाळीस', 46: 'शेहेचाळीस', 47: 'सत्तेचाळीस', 48: 'अठ्ठेचाळीस', 49: 'एकोणपन्नास', 50: 'पन्नास',
  51: 'एक्कावन्न', 52: 'बावन्न', 53: 'त्रेपन्न', 54: 'चौपन्न', 55: 'पंचावन्न', 56: 'छप्पन्न', 57: 'सत्तावन्न', 58: 'अठ्ठावन्न', 59: 'एकोणसाठ', 60: 'साठ',
  61: 'एकसष्ठ', 62: 'पासष्ठ', 63: 'त्रेसष्ठ', 64: 'चौसष्ठ', 65: 'पासष्ठ', 66: 'सहासष्ठ', 67: 'सदुसष्ठ', 68: 'अडुसष्ठ', 69: 'एकोणसत्तर', 70: 'सत्तर',
  71: 'एकाहत्तर', 72: 'बाहत्तर', 73: 'त्र्याहत्तर', 74: 'चौऱ्याहत्तर', 75: 'पंच्याहत्तर', 76: 'शहात्तर', 77: 'सत्त्याहत्तर', 78: 'अठ्ठ्याहत्तर', 79: 'एकोणऐंशी', 80: 'ऐंशी',
  81: 'एक्याऐंशी', 82: 'ब्याऐंशी', 83: 'त्र्याऐंशी', 84: 'चौऱ्याऐंशी', 85: 'पंच्याऐंशी', 86: 'शहाऐंशी', 87: 'सत्त्याऐंशी', 88: 'अठ्ठ्याऐंशी', 89: 'एकोणनव्वद', 90: 'नव्वद',
  91: 'एक्याण्णव', 92: 'ब्याण्णव', 93: 'त्र्याण्णव', 94: 'चौऱ्याण्णव', 95: 'पंच्याण्णव', 96: 'शहाण्णव', 97: 'सत्त्याण्णव', 98: 'अठ्ठ्याण्णव', 99: 'नऊ्याण्णव', 100: 'शंभर'
};

export function numberToWordsMarathi(num: number): string {
  if (num === 0) return 'शून्य रुपये फक्त';
  let rupees = Math.floor(num);
  let result = '';

  const crore = Math.floor(rupees / 10000000);
  rupees %= 10000000;

  const lakh = Math.floor(rupees / 100000);
  rupees %= 100000;

  const thousand = Math.floor(rupees / 1000);
  rupees %= 1000;

  const hundred = Math.floor(rupees / 100);
  const remainder = rupees % 100;

  if (crore > 0) {
    result += (numWordsMarathi[crore] || crore) + ' कोटी ';
  }
  if (lakh > 0) {
    result += (numWordsMarathi[lakh] || lakh) + ' लाख ';
  }
  if (thousand > 0) {
    result += (numWordsMarathi[thousand] || thousand) + ' हजार ';
  }
  if (hundred > 0) {
    result += (hundred === 1 ? 'एकशे ' : (numWordsMarathi[hundred] || hundred) + 'शे ');
  }
  if (remainder > 0) {
    result += (numWordsMarathi[remainder] || remainder) + ' ';
  }

  return (result.trim() || 'शून्य') + ' रुपये फक्त';
}

const numWordsHindi: { [key: number]: string } = {
  0: 'शून्य', 1: 'एक', 2: 'दो', 3: 'तीन', 4: 'चार', 5: 'पाँच', 6: 'छह', 7: 'सात', 8: 'आठ', 9: 'नौ', 10: 'दस',
  11: 'ग्यारह', 12: 'बारह', 13: 'तेरह', 14: 'चौदह', 15: 'पंद्रह', 16: 'सोलह', 17: 'सत्रह', 18: 'अठारह', 19: 'उन्नीस', 20: 'बीस',
  21: 'इक्कीस', 22: 'बाईस', 23: 'तेईस', 24: 'चौबीस', 25: 'पच्चीस', 26: 'छब्बीस', 27: 'सत्ताईस', 28: 'अट्ठाईस', 29: 'उनतीस', 30: 'तीस',
  40: 'चालीस', 50: 'पचास', 60: 'साठ', 70: 'सत्तर', 80: 'अस्सी', 90: 'नब्बे', 100: 'सौ'
};

export function numberToWordsHindi(num: number): string {
  if (num === 0) return 'शून्य रुपये मात्र';
  let rupees = Math.floor(num);
  let result = '';

  const crore = Math.floor(rupees / 10000000);
  rupees %= 10000000;

  const lakh = Math.floor(rupees / 100000);
  rupees %= 100000;

  const thousand = Math.floor(rupees / 1000);
  rupees %= 1000;

  const hundred = Math.floor(rupees / 100);
  const remainder = rupees % 100;

  if (crore > 0) {
    result += (numWordsHindi[crore] || crore) + ' करोड़ ';
  }
  if (lakh > 0) {
    result += (numWordsHindi[lakh] || lakh) + ' लाख ';
  }
  if (thousand > 0) {
    result += (numWordsHindi[thousand] || thousand) + ' हजार ';
  }
  if (hundred > 0) {
    result += (hundred === 1 ? 'एक सौ ' : (numWordsHindi[hundred] || hundred) + ' सौ ');
  }
  if (remainder > 0) {
    result += (numWordsHindi[remainder] || remainder) + ' ';
  }

  return (result.trim() || 'शून्य') + ' रुपये मात्र';
}
