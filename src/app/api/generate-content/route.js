import { NextResponse } from 'next/server';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { HumanMessage } from '@langchain/core/messages';

export async function POST(request) {
    try {
        const body = await request.json();
        const { factSheetText, originalContent } = body;

        if (!factSheetText || !originalContent) {
            return NextResponse.json({ error: 'Missing factSheetText or originalContent' }, { status: 400 });
        }

        // 2. Use Gemini with the enhanced prompt
        const model = new ChatGoogleGenerativeAI({
            model: 'gemini-flash-lite-latest',
            apiKey: process.env.GOOGLE_API_KEY,
        });

        // Let's get the current year to help the model be timeless
        const currentYear = new Date().getFullYear();

        const prompt = `
      You are an expert content editor. Your task is to expand and fix the "Original Web Page Content" based on the "Fact Sheet".

      Follow these instructions carefully:
      Write a new version for the webpage using the following rules:

        Correct any wrong information using the facts.

        Add missing but relevant details from the fact sheet.

        Keep original parts that are not contradicted or covered by the fact sheet.

        Maintain the same structure: headers followed by one or two short, engaging paragraphs.

        Use a fun, lively, storytelling tone that fits a website about châteaux and their owners.

        Ensure the rewritten text is fluent, factual, and consistent.

        Make sure the rewritten version is timeless. For example, instead of saying 10 years ago, say in 2015. 

        In some parts of the text, leave clear placeholders to reference to owners social media accounts. 
      ---
      Fact Sheet (Source of Truth):
      ---
      ${factSheetText}
      ---
      Original Web Page Content (To be rewritten):
      ---
      ${originalContent}
      ---
    `;

        const response = await model.invoke([new HumanMessage(prompt)]);
        const newContent = response.content;

        return NextResponse.json({ newContent });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'An internal error occurred.' }, { status: 500 });
    }
}