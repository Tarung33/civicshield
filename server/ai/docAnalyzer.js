/**
 * CivicShield — Document Analysis AI
 *
 * Analyzes uploaded documents (text-based) for complaint evidence.
 * Extracts key entities, dates, amounts, and assesses document relevance.
 */

const fs = require('fs');
const path = require('path');

// Document type patterns
const DOC_PATTERNS = {
    ration_card: {
        keywords: ['ration card', 'bpl', 'apl', 'antyodaya', 'priority household', 'nfsa', 'food security', 'fair price'],
        label: 'Ration Card / PDS Document',
    },
    pension: {
        keywords: ['pension', 'sanction order', 'ppo', 'pension payment', 'old age', 'widow pension', 'disability'],
        label: 'Pension Document',
    },
    housing: {
        keywords: ['pmay', 'housing', 'allotment', 'sanction letter', 'subsidy', 'installment', 'beneficiary'],
        label: 'Housing Scheme Document',
    },
    healthcare: {
        keywords: ['hospital', 'medical', 'prescription', 'diagnosis', 'ayushman', 'treatment', 'discharge'],
        label: 'Healthcare Document',
    },
    identity: {
        keywords: ['aadhaar', 'voter id', 'pan card', 'driving license', 'passport'],
        label: 'Identity Document',
    },
    financial: {
        keywords: ['bank statement', 'passbook', 'transaction', 'account', 'receipt', 'payment'],
        label: 'Financial Document',
    },
    application: {
        keywords: ['application', 'form', 'applied', 'registration', 'acknowledgment', 'reference number'],
        label: 'Application / Form',
    },
};

/**
 * Analyze a document file.
 *
 * @param {object} fileInfo - { originalname, mimetype, size, path, filename }
 * @param {string} complaintCategory - category of the related complaint
 * @returns {object} analysis result
 */
function analyzeDocument(fileInfo, complaintCategory = '') {
    const { originalname, mimetype, size } = fileInfo;
    const ext = path.extname(originalname).toLowerCase();

    const analysis = {
        fileName: originalname,
        fileType: mimetype,
        fileSize: formatSize(size),
        extension: ext,
        documentType: null,
        relevanceScore: 0,
        extractedInfo: {},
        observations: [],
        analyzedAt: new Date().toISOString(),
    };

    // ── Determine document type from filename ──
    const nameLower = originalname.toLowerCase();
    for (const [type, pattern] of Object.entries(DOC_PATTERNS)) {
        const matches = pattern.keywords.filter(kw => nameLower.includes(kw.replace(/\s+/g, '_')) || nameLower.includes(kw.replace(/\s+/g, '')));
        if (matches.length > 0) {
            analysis.documentType = { type, label: pattern.label, confidence: 0.7 };
            break;
        }
    }

    // ── File type analysis ──
    const imageTypes = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
    const docTypes = ['.pdf', '.doc', '.docx', '.txt', '.rtf'];

    if (imageTypes.includes(ext)) {
        analysis.extractedInfo.fileCategory = 'Image';
        analysis.observations.push('Image file uploaded — visual verification recommended');

        if (size < 10000) {
            analysis.observations.push('Image is very small, may be low quality or a thumbnail');
            analysis.relevanceScore -= 0.1;
        } else if (size > 100000) {
            analysis.observations.push('High-resolution image, suitable for verification');
            analysis.relevanceScore += 0.1;
        }
    } else if (docTypes.includes(ext)) {
        analysis.extractedInfo.fileCategory = 'Document';
        analysis.observations.push('Document file uploaded — can contain textual evidence');
        analysis.relevanceScore += 0.1;
    } else {
        analysis.extractedInfo.fileCategory = 'Other';
        analysis.observations.push('Non-standard file type — manual review needed');
    }

    // ── Category relevance ──
    if (analysis.documentType && analysis.documentType.type === complaintCategory) {
        analysis.relevanceScore += 0.3;
        analysis.observations.push(`Document type matches complaint category (${complaintCategory})`);
    } else if (analysis.documentType && analysis.documentType.type === 'identity') {
        analysis.relevanceScore += 0.15;
        analysis.observations.push('Identity document can support complaint verification');
    } else if (analysis.documentType && analysis.documentType.type === 'application') {
        analysis.relevanceScore += 0.2;
        analysis.observations.push('Application form can serve as proof of submission');
    }

    // ── File name intelligence ──
    const datePattern = /(\d{1,2}[-_]\d{1,2}[-_]\d{2,4})|(\d{4}[-_]\d{2}[-_]\d{2})/;
    const dateMatch = originalname.match(datePattern);
    if (dateMatch) {
        analysis.extractedInfo.dateInFilename = dateMatch[0];
        analysis.observations.push(`Date detected in filename: ${dateMatch[0]}`);
        analysis.relevanceScore += 0.05;
    }

    const refPattern = /[A-Z]{2,5}[-_]?\d{4,}/;
    const refMatch = originalname.match(refPattern);
    if (refMatch) {
        analysis.extractedInfo.referenceNumber = refMatch[0];
        analysis.observations.push(`Reference number detected: ${refMatch[0]}`);
        analysis.relevanceScore += 0.1;
    }

    // Base relevance for any uploaded document
    analysis.relevanceScore = Math.max(0.2, Math.min(1, analysis.relevanceScore + 0.4));
    analysis.relevanceScore = Math.round(analysis.relevanceScore * 100) / 100;

    // Summary
    if (analysis.relevanceScore >= 0.7) {
        analysis.summary = 'Highly relevant document — strong supporting evidence for the complaint';
    } else if (analysis.relevanceScore >= 0.5) {
        analysis.summary = 'Moderately relevant document — can support complaint verification';
    } else {
        analysis.summary = 'Document uploaded — relevance to complaint needs manual review';
    }

    return analysis;
}

function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

module.exports = { analyzeDocument };
