import {test,expect} from "@playwright/test";
test.describe("real model inference",()=>{
 test.skip(process.env.TOOLINGER_REAL_AI!=="1","First-use public model downloads are tested in the dedicated inference workflow.");
 test.setTimeout(240000);
 test("sentiment classifier",async({page})=>{await page.goto("tools/ai-sentiment/");await page.getByLabel("Input text").fill("I love this wonderful day.");await page.getByRole("button",{name:"Run local AI"}).click();await expect(page.getByText(/Positive.*confidence/)).toBeVisible({timeout:200000});});
 test("semantic similarity",async({page})=>{await page.goto("tools/ai-semantic-similarity/");await page.getByLabel("Input text").nth(0).fill("A cat sleeps on the sofa.");await page.getByLabel("Input text").nth(1).fill("A cat sleeps on the sofa.");await page.getByRole("button",{name:"Run local AI"}).click();await expect(page.getByText(/Semantic similarity: 100.0%/)).toBeVisible({timeout:200000});});
 test("extractive summary",async({page})=>{await page.goto("tools/ai-extractive-summary/");await page.getByLabel("Input text").fill("The library opens today. Readers borrow books. The library offers books to the community.");await page.getByRole("button",{name:"Run local AI"}).click();await expect(page.locator("[aria-live=polite]").filter({hasText:/The library|Readers borrow/})).toBeVisible({timeout:200000});});
 test("keyword extraction",async({page})=>{await page.goto("tools/ai-keyword-extractor/");await page.getByLabel("Input text").fill("The garden contains flowers, plants and vegetables. Gardening improves healthy outdoor routines.");await page.getByRole("button",{name:"Run local AI"}).click();await expect(page.locator("[aria-live=polite]").filter({hasText:/garden|flower|plant|vegetable/})).toBeVisible({timeout:200000});});
});
