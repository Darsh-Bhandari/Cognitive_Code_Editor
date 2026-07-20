import * as vscode from 'vscode';
import * as dotenv from 'dotenv';
import * as path from 'path';

// 1. Calculate the exact path to the .env file
// __dirname is 'out/src', so we go up two levels to the root
const envPath = path.resolve(__dirname, '../.env');
console.log('[GroqClient] Attempting to load .env from:', envPath);

// 2. Load the .env file and log the result
const dotenvResult = dotenv.config({ path: envPath });
if (dotenvResult.error) {
    console.error('[GroqClient] Failed to load .env file:', dotenvResult.error);
} else {
    console.log('[GroqClient] .env loaded! Available env keys:', Object.keys(process.env).filter(k => k.includes('GROQ')));
}

// 3. Read the key
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
console.log('[GroqClient] GROQ_API_KEY is:', GROQ_API_KEY ? '***PRESENT***' : 'MISSING');

const GROQ_MODEL = 'llama-3.1-8b-instant';

const SYSTEM_PROMPT = `You are an expert software architect creating cognitive aids for developers. 
Analyze the provided code and generate a structured report with EXACTLY these 5 sections. 
Do not include any introductory or concluding text outside these sections.

## 1. General Summary
A concise 2-3 sentence plain-English overview of what this file does.

## 2. Key Logic
Bullet points explaining the core business logic, decision points, and algorithms. Flag any hidden complexity or "gotchas."

## 3. Architecture & Connections
Explain how this file connects to others - what it imports and what files likely import it.

## 4. Main Components
List the key functions, classes, constants, and API calls with brief descriptions. Format as a bulleted list.

## 5. How to Use
Practical instructions on how this file is executed or called. Is it an entry point? Does it need to be called by another file?

Format your response in clean Markdown. Be specific and avoid generic statements.`;

// Define a simple interface for the Groq API response
interface GroqResponse {
    choices: {
        message: {
            content: string;
        };
    }[];
}

export async function generateContext(code: string, fileName: string): Promise<string> {
    console.log('[GroqClient] generateContext called for:', fileName);
    console.log('[GroqClient] API Key present:', !!GROQ_API_KEY);
    
    if (!GROQ_API_KEY) {
        console.error('[GroqClient] API key is missing!');
        return "️ **API Key Missing**: Please create a `.env` file in the root directory and add `GROQ_API_KEY=your_key_here`.";
    }

    try {
        console.log('[GroqClient] Making API request to Groq...');
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${GROQ_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: GROQ_MODEL,
                messages: [
                    { role: 'system', content: SYSTEM_PROMPT },
                    { role: 'user', content: `File: ${fileName}\n\nCode:\n\`\`\`typescript\n${code}\n\`\`\`` }
                ],
                temperature: 0.3,
                max_tokens: 2000
            })
        });

        console.log('[GroqClient] Response status:', response.status);

        if (!response.ok) {
            const errorData = await response.text();
            console.error('[GroqClient] API error:', errorData);
            return `⚠️ **Groq API Error**: ${response.status} - ${errorData}`;
        }

        const data = await response.json() as GroqResponse;
        console.log('[GroqClient] Successfully received response');
        return data.choices[0].message.content;

    } catch (error: any) {
        console.error('[GroqClient] Exception:', error);
        return `⚠️ **Network Error**: ${error.message}`;
    }
}

// Helper to split the LLM response into our 5 specific sections
export function parseContextSections(markdown: string): { title: string, content: string }[] {
    const sections: { title: string, content: string }[] = [];
    
    // Split by the exact headers we asked for
    const headers = [
        "## 1. General Summary",
        "## 2. Key Logic",
        "## 3. Architecture & Connections",
        "## 4. Main Components",
        "## 5. How to Use"
    ];

    let currentSection = "";
    let currentContent = "";

    const lines = markdown.split('\n');
    
    for (const line of lines) {
        if (headers.includes(line.trim())) {
            if (currentSection) {
                sections.push({ title: currentSection, content: currentContent.trim() });
            }
            currentSection = line.replace('## ', '');
            currentContent = "";
        } else {
            currentContent += line + '\n';
        }
    }
    
    // Push the last section
    if (currentSection) {
        sections.push({ title: currentSection, content: currentContent.trim() });
    }

    return sections;
}