import { NextResponse } from 'next/server';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { HumanMessage } from '@langchain/core/messages';
import { CheerioWebBaseLoader } from '@langchain/community/document_loaders/web/cheerio';
import mammoth from 'mammoth';
import { z } from "zod";

export async function POST(request) {
    try {
        const formData = await request.formData();
        const file = formData.get('file');
        const url = formData.get('url');

        if (!file || !url) {
            return NextResponse.json({ error: 'Missing file or URL' }, { status: 400 });
        }

        // 1️⃣ Extract text from .docx
        const fileBuffer = await file.arrayBuffer();
        const { value: factSheetText } = await mammoth.extractRawText({ buffer: fileBuffer });

        // 2️⃣ Load web content
        const loader = new CheerioWebBaseLoader(url, { selector: 'main' });
        const docs = await loader.load();
        const webPageContent = docs.map((doc) => doc.pageContent).join('\n\n');

        const model_1 = new ChatGoogleGenerativeAI({
            model: 'gemini-flash-lite-latest',
            apiKey: process.env.GOOGLE_API_KEY,
        });
        const model_2 = new ChatGoogleGenerativeAI({
            model: 'gemini-flash-lite-latest',
            temperature: 0.1,
            apiKey: process.env.GOOGLE_API_KEY,
        });

        // 🧹 Clean up the web page
        const cleaningPrompt = `
        Clean the following text extracted from a web page. Keep only the main relevant body text.
        ---
        ${webPageContent}
        `;
        const cleanedResponse = await model_1.invoke([new HumanMessage(cleaningPrompt)]);
        const cleanedContent = cleanedResponse.content;


        const factCheckSchema = z.array(
            z.object({
                incorrect_statement: z.string().describe("The incorrect statement found on the webpage."),
                correct_statement: z.string().describe("The correct version of the statement from the fact sheet."),
                explanation: z.string().describe("Why the statement is incorrect."),
            })
        );

        const structured_model = model_2.withStructuredOutput(factCheckSchema)

        // 🧠 Fact-check prompt
        const comparisonPrompt = `
        You are an expert fact-checking assistant.
        Your goal is to identify and correct factual inaccuracies on a website that features stories of château owners, based on a verified fact sheet. 
        Compare the following "Web Page Content" with the "Fact Sheet" and identify factual discrepancies.
        For each issue, provide: incorrect_statement, correct_statement, and explanation.
        Make sure to identify all incorrect statements on the web page. 
        If things are outdated, for example the page sais it was purchased 10 years ago but it is no longer relevant, consider that a mistake.  
        If something is not explicitly mentioned in the fact sheet but is on the website, assume that is correct. 

        Web Page Content:
        ---
        ${cleanedContent}
        ---

        Fact Sheet:
        ---
        ${factSheetText}
        ---
        `;

        const response = await structured_model.invoke([new HumanMessage(comparisonPrompt)]);

        console.log(response)

        // The parser enforces structured JSON output
        const parsedOutput = response

        return NextResponse.json({
            comparison: parsedOutput,
            originalContent: cleanedContent,
        });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
    }
}