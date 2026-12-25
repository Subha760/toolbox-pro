import {test,expect} from "@playwright/test";
test("legacy planner records migrate and persist in IndexedDB",async({page})=>{
 await page.addInitScript(()=>{if(!sessionStorage.getItem("legacy-seed")){localStorage.setItem("toolinger-daily-tasks",JSON.stringify([{id:"legacy",title:"Existing task",done:false,due:"",priority:"Normal"}]));sessionStorage.setItem("legacy-seed","yes");}});
 await page.goto("tools/daily-planner/");
 await expect(page.locator(".daily-list")).toContainText("Existing task");
 expect(await page.evaluate(()=>localStorage.getItem("toolinger-daily-tasks"))).toBeNull();
 await page.getByLabel("Task",{exact:true}).fill("New task");
 await page.getByRole("button",{name:"Add task",exact:true}).click();
 await expect(page.locator(".daily-list")).toContainText("New task");
 await page.reload();await expect(page.locator(".daily-list")).toContainText("Existing task");await expect(page.locator(".daily-list")).toContainText("New task");
 await page.goto("my-space/");await expect(page.locator(".my-space")).toContainText("Storage engine: IndexedDB");
});
test("Hindi and Bengali shell language persists",async({page})=>{await page.goto("./");await page.getByLabel("Interface language").selectOption("hi");await expect(page.locator("html")).toHaveAttribute("lang","hi");await expect(page.locator(".header-nav")).toContainText("दैनिक जीवन");await page.reload();await expect(page.getByLabel("Interface language")).toHaveValue("hi");await page.getByLabel("Interface language").selectOption("bn");await expect(page.locator(".header-nav")).toContainText("দৈনন্দিন জীবন");await expect(page.locator("html")).toHaveAttribute("lang","bn");});
