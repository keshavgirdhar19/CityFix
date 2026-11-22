import { AIAnalysisResult, CivicCategory, IssueSeverity } from '@cityfix/types';
import { CIVIC_CATEGORIES } from './constants';

const KEYWORD_MAP: Record<CivicCategory, string[]> = {
  pothole: ['pothole', 'crater', 'asphalt', 'bitumen', 'tarmac', 'road dent', 'bump', 'gaddha', 'gaddhe'],
  garbage: ['garbage', 'trash', 'waste', 'dump', 'dustbin', 'litter', 'kachra', 'smell', 'plastic', 'refuse'],
  streetlight: ['streetlight', 'street light', 'lamp', 'dark', 'bulb', 'light pole', 'flickering', 'no light'],
  water_leakage: ['water', 'pipe', 'leak', 'pipeline', 'overflow', 'jal', 'burst', 'tap', 'drinking water'],
  drainage: ['drain', 'drainage', 'sewer', 'sewage', 'gutter', 'naali', 'manhole', 'backflow', 'clogged'],
  traffic: ['traffic', 'jam', 'congestion', 'signal', 'light red', 'blockage', 'choke', 'illegal parking'],
  damaged_road: ['crack', 'damaged road', 'sidewalk', 'pavement', 'footpath', 'broken road', 'ruts'],
  accessibility: ['wheelchair', 'ramp', 'barrier', 'tactile', 'blind', 'disabled', 'stairs only', 'inaccessible'],
  infrastructure: ['bridge', 'bus stop', 'shelter', 'railing', 'bench', 'park', 'wall', 'boundary', 'monument'],
  public_safety: ['wire', 'electric', 'shock', 'hazard', 'exposed', 'fire', 'danger', 'tree falling', 'deep pit'],
  cctv: ['cctv', 'camera', 'surveillance', 'blindspot', 'security camera', 'broken camera', 'monitoring'],
  police: ['police', 'patrol', 'beat patrol', 'cop', 'booth', 'police station', 'pcr', 'security post'],
  theft: ['theft', 'thief', 'robbery', 'snatching', 'chain snatching', 'mugging', 'stolen', 'pickpocket', 'burglar'],
};

export function runRuleBasedAIAnalysis(
  text: string,
  imageMeta?: { name?: string; size?: number; type?: string }
): AIAnalysisResult {
  const normalized = (text + ' ' + (imageMeta?.name || '')).toLowerCase();

  let matchedCategory: CivicCategory = 'pothole';
  let highestScore = 0;

  for (const [cat, keywords] of Object.entries(KEYWORD_MAP) as [CivicCategory, string[]][]) {
    let score = 0;
    for (const kw of keywords) {
      if (normalized.includes(kw)) {
        score += 2;
      }
    }
    if (score > highestScore) {
      highestScore = score;
      matchedCategory = cat;
    }
  }

  // Determine severity based on safety cues
  let severity: IssueSeverity = 'medium';
  let isEmergency = false;
  const criticalKeywords = ['danger', 'shock', 'exposed wire', 'flood', 'accident', 'deep pit', 'collapse', 'fire', 'emergency'];
  const highKeywords = ['burst', 'blocked', 'major', 'huge', 'deep', 'overflow', 'night', 'dark'];

  if (criticalKeywords.some(kw => normalized.includes(kw)) || matchedCategory === 'public_safety') {
    severity = 'critical';
    isEmergency = true;
  } else if (highKeywords.some(kw => normalized.includes(kw))) {
    severity = 'high';
  } else if (normalized.length < 25 && highestScore <= 1) {
    severity = 'low';
  }

  const catMeta = CIVIC_CATEGORIES[matchedCategory];

  const hindiDescriptions: Record<CivicCategory, string> = {
    pothole: 'सड़क पर खतरनाक गड्ढा देखा गया है, जिससे दोपहिया और चारपहिया वाहनों को दुर्घटना का खतरा है। तत्काल मरम्मत आवश्यक है।',
    garbage: 'सड़क किनारे भारी मात्रा में कचरा व ठोस अपशिष्ट जमा है। दुर्गंध और संक्रामक बीमारियों का खतरा है, तत्काल सफाई की आवश्यकता है।',
    streetlight: 'मुख्य मार्ग पर स्ट्रीट लाइट खराब या बंद है, जिससे रात्रि में अंधकार और सुरक्षा जोखिम बना हुआ है।',
    water_leakage: 'सार्वजनिक जल आपूर्ति पाइपलाइन में लीकेज से भारी मात्रा में स्वच्छ पेयजल बर्बाद हो रहा है।',
    drainage: 'नाली और सीवर जाम होने से गंदा पानी सड़क पर बह रहा है। तत्काल सफाई और निकासी की आवश्यकता है।',
    traffic: 'यातायात सिग्नल में खराबी और अवरोध के कारण भीषण जाम लगा हुआ है। यातायात पुलिस की तैनाती आवश्यक है।',
    damaged_road: 'सड़क और पैदल मार्ग बुरी तरह क्षतिग्रस्त है, जिससे पैदल यात्रियों और वाहनों को असुविधा हो रही है।',
    accessibility: 'सार्वजनिक स्थल पर दिव्यांगजनों के लिए रैंप या सुगम मार्ग अवरुद्ध है।',
    infrastructure: 'सार्वजनिक बुनियादी ढांचे जैसे बस स्टॉप, फुटओवर ब्रिज या रेलिंग में टूट-फूट हुई है।',
    public_safety: 'खुले बिजली के तार, असुरक्षित गड्ढे या गिरने की स्थिति में मौजूद पेड़ से जान-माल को गंभीर खतरा है।',
    cctv: 'सार्वजनिक सुरक्षा हेतु सीसीटीवी कैमरा खराब या ब्लाइंडस्पॉट क्षेत्र है, जहां नई निगरानी की तत्काल आवश्यकता है।',
    police: 'क्षेत्र में पुलिस गश्त व सुरक्षा बूथ सक्रिय नहीं है, नागरिकों की सुरक्षा हेतु पुलिस तैनाती आवश्यक है।',
    theft: 'क्षेत्र में लगातार चोरी, छिनैती या झपटमारी की घटनाएं हो रही हैं, यह उच्च जोखिम वाला संवेदनशील क्षेत्र है।',
  };

  const hazards: string[] = [];
  if (severity === 'critical' || severity === 'high') {
    hazards.push('Immediate risk of vehicle damage or physical injury');
    if (matchedCategory === 'public_safety') hazards.push('Live electrical contact or structural failure danger');
    if (matchedCategory === 'drainage' || matchedCategory === 'garbage') hazards.push('Public health and vector-borne infection risk');
  } else {
    hazards.push('Pedestrian inconvenience and minor transit delays');
  }

  return {
    detected_issue: `${catMeta.name} identified in civic zone`,
    category: matchedCategory,
    confidence: highestScore > 0 ? 0.88 : 0.72,
    severity,
    severity_reason: `Evaluated via rule-based heuristic triage: category is ${matchedCategory} with severity level ${severity} based on detected environmental indicators.`,
    description_en: `Inspection indicates ${catMeta.name.toLowerCase()} requiring municipal attention. Assigned to ${catMeta.defaultDepartment}.`,
    description_hi: hindiDescriptions[matchedCategory],
    hazards_identified: hazards,
    is_emergency: isEmergency,
    recommended_department: catMeta.defaultDepartment,
    estimated_resolution_hours: catMeta.slaHours,
    provider: 'rule_based_fallback',
    model_name: 'cityfix-heuristic-v1',
    analyzed_at: new Date().toISOString(),
  };
}
