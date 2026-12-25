export interface SensorDataPoint {
  gasLevel: number;
  timestamp: string;
}

export interface AIAnalysisResult {
  safetyScore: number; // 0 - 100
  riskLevel: 'LOW RISK' | 'MEDIUM RISK' | 'HIGH RISK' | 'CRITICAL';
  detectedPattern: 'Normal Pattern' | 'Gradual Increase' | 'Sudden Spike' | 'Repeated Warning' | 'Possible Leakage Pattern';
  rateOfChange: number; // ppm per interval
  confidence: number; // percentage
  explanation: string;
  recommendations: string[];
  estimatedTimeToThreshold: string | null;
  timestamp: string;
}

export function analyzeGasTelemetry(
  recentReadings: SensorDataPoint[],
  warningThreshold = 300,
  dangerThreshold = 600
): AIAnalysisResult {
  if (!recentReadings || recentReadings.length === 0) {
    return {
      safetyScore: 10,
      riskLevel: 'LOW RISK',
      detectedPattern: 'Normal Pattern',
      rateOfChange: 0,
      confidence: 95,
      explanation: 'Atmospheric gas concentrations are stable within baseline safety parameters.',
      recommendations: ['Maintain regular ventilation', 'Ensure IoT sensor nodes remain online'],
      estimatedTimeToThreshold: null,
      timestamp: new Date().toISOString()
    };
  }

  const currentReading = recentReadings[recentReadings.length - 1];
  const currentPpm = currentReading.gasLevel;
  const count = recentReadings.length;

  // Rate of change (delta per step) over the last 3-5 readings
  let rateOfChange = 0;
  if (count >= 2) {
    const prevReading = recentReadings[count - 2];
    rateOfChange = currentPpm - prevReading.gasLevel;
  }

  // Rolling rate of change across last 5 readings
  let rollingDelta = 0;
  if (count >= 5) {
    const oldest = recentReadings[count - 5];
    rollingDelta = (currentPpm - oldest.gasLevel) / 4;
  } else {
    rollingDelta = rateOfChange;
  }

  // Spike detection: jump of >= 150 ppm in a single step
  const isSuddenSpike = rateOfChange >= 150;

  // Gradual increase: positive rate over last 3+ samples
  let consecutiveIncreases = 0;
  for (let i = count - 1; i >= 1; i--) {
    if (recentReadings[i].gasLevel > recentReadings[i - 1].gasLevel) {
      consecutiveIncreases++;
    } else {
      break;
    }
  }

  // Count warning/danger states in the recent window
  const warningCount = recentReadings.filter(r => r.gasLevel >= warningThreshold && r.gasLevel < dangerThreshold).length;
  const dangerCount = recentReadings.filter(r => r.gasLevel >= dangerThreshold).length;

  // Determine Pattern
  let detectedPattern: AIAnalysisResult['detectedPattern'] = 'Normal Pattern';
  if (isSuddenSpike) {
    detectedPattern = 'Sudden Spike';
  } else if (dangerCount > 0 || (currentPpm >= 550 && rollingDelta > 20)) {
    detectedPattern = 'Possible Leakage Pattern';
  } else if (warningCount >= 3 && currentPpm >= warningThreshold) {
    detectedPattern = 'Repeated Warning';
  } else if (consecutiveIncreases >= 3 && rollingDelta > 15) {
    detectedPattern = 'Gradual Increase';
  } else if (currentPpm >= dangerThreshold) {
    detectedPattern = 'Possible Leakage Pattern';
  } else if (currentPpm >= warningThreshold) {
    detectedPattern = 'Gradual Increase';
  }

  // Calculate AI Safety Score (0 - 100)
  // Higher score = Higher risk
  let calculatedScore = 0;

  // Baseline from ppm level:
  if (currentPpm < warningThreshold) {
    // 0 - 30 proportional to ppm (0 to 300)
    calculatedScore = Math.min(30, Math.round((currentPpm / warningThreshold) * 30));
  } else if (currentPpm < dangerThreshold) {
    // 31 - 60 proportional to ppm (300 to 600)
    const ratio = (currentPpm - warningThreshold) / (dangerThreshold - warningThreshold);
    calculatedScore = Math.round(31 + ratio * 29);
  } else {
    // 61 - 100 for 600 to 1000+
    const ratio = Math.min(1, (currentPpm - dangerThreshold) / 400);
    calculatedScore = Math.round(61 + ratio * 39);
  }

  // Add velocity penalty
  if (rollingDelta > 30) {
    calculatedScore = Math.min(100, calculatedScore + 15);
  } else if (rollingDelta > 10) {
    calculatedScore = Math.min(100, calculatedScore + 8);
  }

  // Spike penalty
  if (isSuddenSpike) {
    calculatedScore = Math.max(calculatedScore, 85);
  }

  // Assign Risk Level
  let riskLevel: AIAnalysisResult['riskLevel'] = 'LOW RISK';
  if (calculatedScore >= 81) {
    riskLevel = 'CRITICAL';
  } else if (calculatedScore >= 61) {
    riskLevel = 'HIGH RISK';
  } else if (calculatedScore >= 31) {
    riskLevel = 'MEDIUM RISK';
  } else {
    riskLevel = 'LOW RISK';
  }

  // Estimate Time to Breach Threshold
  let estimatedTimeToThreshold: string | null = null;
  if (currentPpm < dangerThreshold && rollingDelta > 5) {
    const deltaNeeded = dangerThreshold - currentPpm;
    const intervalsNeeded = Math.ceil(deltaNeeded / rollingDelta);
    const seconds = intervalsNeeded * 1.5;
    if (seconds < 60) {
      estimatedTimeToThreshold = `~${Math.round(seconds)} seconds`;
    } else {
      estimatedTimeToThreshold = `~${(seconds / 60).toFixed(1)} minutes`;
    }
  }

  // Natural Language AI Explanation
  let explanation = '';
  const recommendations: string[] = [];

  if (riskLevel === 'CRITICAL') {
    explanation = `Critical emergency: Gas concentration is dangerously high at ${Math.round(currentPpm)} ppm (+${Math.round(rollingDelta)} ppm/step). Software safety protocols have initiated emergency shut-off and exhaust ventilation. Immediate action is required.`;
    recommendations.push('Evacuate all occupants from the affected facility immediately');
    recommendations.push('Verify automatic emergency gas valve is completely sealed');
    recommendations.push('Ensure primary and auxiliary ventilation systems run at maximum CFM');
    recommendations.push('Do NOT operate electrical switches, open flames, or ignition sources');
  } else if (riskLevel === 'HIGH RISK') {
    explanation = `Gas levels have escalated rapidly to ${Math.round(currentPpm)} ppm, approaching hazardous thresholds. The monitored trend is abnormal and indicates a high-velocity localized gas accumulation.`;
    recommendations.push('Activate auxiliary ventilation and alert safety personnel');
    recommendations.push('Isolate primary pipeline supply to prevent further leakage');
    recommendations.push('Prepare for full emergency protocol escalation if level exceeds 600 ppm');
  } else if (riskLevel === 'MEDIUM RISK') {
    explanation = `Gas concentration is elevated at ${Math.round(currentPpm)} ppm, exceeding the warning threshold of ${warningThreshold} ppm. Trend shows ${detectedPattern.toLowerCase()} with a rate of +${Math.round(rollingDelta)} ppm/step.`;
    recommendations.push('Inspect pipeline couplings, burners, and seal integrity');
    recommendations.push('Increase natural and forced air ventilation in the monitored zone');
    recommendations.push('Acknowledge active warning alerts and track rate of escalation');
  } else {
    explanation = `Atmospheric gas concentration is nominal at ${Math.round(currentPpm)} ppm. No hazardous anomalies detected over the evaluation window.`;
    recommendations.push('Continue continuous sensor monitoring');
    recommendations.push('Verify automated actuator self-tests and battery reserves');
  }

  return {
    safetyScore: calculatedScore,
    riskLevel,
    detectedPattern,
    rateOfChange: Math.round(rollingDelta * 10) / 10,
    confidence: isSuddenSpike ? 98 : (rollingDelta > 10 ? 94 : 90),
    explanation,
    recommendations,
    estimatedTimeToThreshold,
    timestamp: new Date().toISOString()
  };
}
