// Run against a provisioned test shop using a disposable member supplied by the operator.
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const { TEST_BASE_URL, TEST_USERNAME, TEST_PASSWORD, TEST_RUN_ID } = process.env;
assert.ok(TEST_BASE_URL && TEST_USERNAME && TEST_PASSWORD, "Set TEST_BASE_URL, TEST_USERNAME and TEST_PASSWORD.");
assert.match(TEST_RUN_ID || "", /^[A-Za-z0-9-]{1,60}$/, "Set TEST_RUN_ID to a unique alphanumeric run identifier.");
const base = new URL(TEST_BASE_URL).origin;
const customerName = "TEST " + TEST_RUN_ID + " khách";
const productName = "TEST " + TEST_RUN_ID + " sản phẩm";
const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: base, viewport: { width: 1280, height: 860 }, locale: "vi-VN" });
const page = await context.newPage();
page.setDefaultTimeout(30000);
page.on("dialog", async dialog => { await dialog.accept(); });
const verify = expect.configure({ timeout: 30000 });

async function save(button, detailPath) {
  await page.getByRole("button", { name: button, exact: true }).click();
  await page.waitForURL(url => new RegExp("^/" + detailPath + "/[a-f0-9-]{36}$").test(url.pathname));
}
async function expectNoOverflow() {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Page overflows mobile viewport at " + new URL(page.url()).pathname);
}

try {
  await page.goto("/orders");
  await verify(page).toHaveURL(/\/login$/);
  await page.getByLabel("Tên tài khoản", { exact: true }).fill(TEST_USERNAME);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await verify(page.getByRole("heading", { name: "Tổng quan", exact: true })).toBeVisible();

  await page.goto("/customers/new");
  await page.getByLabel("Họ và tên").fill(customerName);
  await page.getByLabel("Thẻ khách hàng").fill("QA");
  await page.getByLabel("Ghi chú chăm sóc").fill("Dữ liệu kiểm thử " + TEST_RUN_ID);
  await save("Lưu khách hàng", "customers");
  const customerURL = page.url();
  await verify(page.getByRole("heading", { name: customerName })).toBeVisible();
  await verify(page.getByRole("button", { name: "Xóa khách hàng", exact:true })).toBeVisible();
  await page.getByRole("link", { name: "Chỉnh sửa", exact: true }).click();
  await page.getByLabel("Địa chỉ").fill("Địa chỉ kiểm thử");
  await save("Lưu khách hàng", "customers");
  await verify(page.getByText("Địa chỉ kiểm thử", {exact:true})).toBeVisible();

  await page.goto("/products/new");
  await page.getByLabel("Tên sản phẩm").fill(productName);
  await page.getByLabel("Kích cỡ").fill("M");
  await page.getByLabel("Giá bán (đ)").fill("12500");
  await page.getByLabel("Tồn kho", { exact: true }).fill("5");
  await page.getByLabel("Ngưỡng cảnh báo").fill("4");
  await save("Lưu sản phẩm", "products");
  const productURL = page.url();
  await verify(page.getByRole("button", { name: "Xóa sản phẩm", exact:true })).toBeVisible();

  async function createOrder(quantity, initialState) {
    await page.goto(customerURL);
    await page.getByRole("main").getByRole("link", { name: "Tạo đơn hàng" }).click();
    await page.getByLabel("Thêm sản phẩm").fill(productName);
    await page.getByRole("button", { name: new RegExp("^" + productName) }).click();
    await page.getByLabel("Số lượng").fill(String(quantity));
    await page.locator('select[name="source"]').selectOption("Zalo");
    await page.locator('select[name="status"]').selectOption(initialState);
    await page.getByLabel("Ghi chú", { exact:true }).fill("TEST " + TEST_RUN_ID);
    await save("Lưu đơn hàng", "orders");
    await verify(page.getByRole("cell", { name: productName, exact:true })).toBeVisible();
    return page.url();
  }
  async function changeState(next, label) {
    await page.getByLabel("Đổi trạng thái đơn").selectOption(next);
    if (next === "cancelled") await page.getByLabel("Lý do hủy").fill("TEST " + TEST_RUN_ID);
    await page.getByRole("button", {name:"Lưu", exact:true}).click();
    if (next === "cancelled" || next === "completed") await verify(page.locator(".badge").filter({hasText:label})).toBeVisible();
    else {
      const status = page.getByLabel("Đổi trạng thái đơn");
      await verify(status).toHaveValue("");
      await verify(status.locator("option:checked")).toHaveText(label);
    }
  }
  async function confirmStock(quantity) {
    await page.goto(productURL);
    await verify(page.getByLabel("Tồn kho", { exact:true })).toHaveValue(String(quantity));
  }

  const firstOrder = await createOrder(2, "confirmed");
  await confirmStock(3);
  await page.goto(firstOrder);
  await changeState("completed", "Hoàn thành");
  await page.goto(customerURL);
  await verify(page.locator("dl div").filter({has:page.getByText("Đơn hoàn thành", {exact:true})}).locator("dd")).toHaveText("1");
  await verify(page.locator("dl div").filter({has:page.getByText("Tổng đã mua", {exact:true})}).locator("dd")).toHaveText(/25.000/);

  const secondOrder = await createOrder(1, "draft");
  await confirmStock(3);
  await page.goto(secondOrder);
  await changeState("confirmed", "Đã xác nhận");
  await confirmStock(2);
  await page.goto(secondOrder);
  await changeState("cancelled", "Đã hủy");
  await confirmStock(3);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/products?stock=low&q=" + encodeURIComponent(productName));
  await verify(page.getByRole("link", {name:productName, exact:true})).toBeVisible();
  await expectNoOverflow();
  await page.getByRole("button", {name:"Menu điều hướng"}).click();
  await page.getByRole("navigation", {name:"Điều hướng chính"}).getByRole("link", {name:"Khách hàng"}).click();
  await page.getByLabel("Tìm khách").fill(customerName);
  await page.getByRole("button", {name:"Lọc",exact:true}).click();
  await verify(page.getByRole("link", {name:customerName, exact:true})).toBeVisible();
  await expectNoOverflow();

  await page.goto("/reports");
  await verify(page.getByRole("heading", {name:"Báo cáo kinh doanh"})).toBeVisible();
  await verify(page.locator('[aria-label="Biểu đồ doanh thu theo ngày"] .recharts-surface').first()).toBeVisible();
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("link", {name:"Xuất Excel"}).click();
  const download = await downloadEvent;
  assert.match(download.suggestedFilename(), /\.xlsx$/i);
  assert.equal(await download.failure(), null);
  await expectNoOverflow();
  const chat = await context.request.post("/api/chat", {
    data: { messages: [{role:"user", text:"Tra tồn kho thấp và cho biết sản phẩm " + productName + " còn bao nhiêu? Hãy ghi đủ tên sản phẩm."}] },
    timeout: 70000,
  });
  assert.equal(chat.status(), 200);
  assert.ok((await chat.json()).answer.includes(productName), "Gemini answer should include the seeded product.");
  console.log("PASS login, customer create/edit, product creation, order snapshots, stock reservation/restoration, history, filters, mobile navigation, Excel export and Gemini data lookup. Run " + TEST_RUN_ID);
} finally {
  await browser.close();
}
