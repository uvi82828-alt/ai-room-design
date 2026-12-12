# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
- 2026-11-30 · 只用业主的 ChatGPT 订阅（GPT）额度继续做这个网站；额度用完就立刻停下，不重试，也不切换到 Grok 或其他模型账号，等业主通知后再继续。 — owner's words: "继续使用GPT额度做，用完即停，不要使用grok额度" — examples, not rules: 额度一用完就立即停止; 不要使用grok额度; 先暂停吧，额度消耗太快了 — why: 业主两次明确要求控制额度，并点名不要使用 Grok。 (from dijiang:turn_dab723a4be724a0eae94)
- 2026-11-29 · 本项目只使用当前模型账号；额度一旦用完，立即停止，不重试、不切换到其他模型账号，等业主再次通知。 — owner's words: "额度恢复了，请继续，用完即停止，不要切换grok" (from dijiang:turn_61fe32c7f8af48088761)

## Never do
_(none yet)_

## Product decisions
- 2026-12-06 · Maker chose build: In the one shared contact-message component used on / and /contact/, put data-jtbd-action on the actual enabled type=submit Send message button (not the contain — why: Both QA failures reproduce on the current version (2/2 each): the shared contact-message surface now exists on both routes after the previous build, but its actual submit action cannot be discovered. This is a rendered control/instrumentati (from run_c40345f7-0e9-infra-qa)
- 2026-12-06 · Maker chose build: Render a single reusable contact-message component with data-capability="contact-message" on both /contact/ and a discoverable section of / below the photo work — why: The approved PRD places support on /contact/, and a working form is actually rendered there, but inspection of the deployed DOM finds no [data-capability] anywhere. The platform's fixed Chromium/WebKit real-use probe searches / for contact- (from run_edd5e1aa-b1e-infra-qa)
- 2026-12-06 · 首版只交付本机读图、单件框选、同图对照及导出；不得把框选冒充家具替换或声称已验证像素锁定。 — why: PRD 竞争对照 T1/T3、工具验收与冻结完成标准明确真实替换待设备和质量实测；差异承诺中的替换及像素锁定是后续验证目标，不是可凭空补出的首版结果。 (from run_edd5e1aa-b1e-infra-qa)

## Open issues
- 2026-12-12 · QA keeps finding: semantic:backend:visitor-link:/api/auth/google/start:the link "Sign in with Google" to /api/auth/google/start on /, /pricing/, /about/, /contact/ answers HTTP 409 application/json {"error":"google_auth_ — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_e9b5a850-3da-infra-qa)
- 2026-12-12 · QA keeps finding: semantic:backend:visitor-link:/api/pay/checkout?plan=starter-monthly:the link "Choose Starter monthly" to /api/pay/checkout?plan=starter-monthly on /pricing/ answers HTTP 404 application/json {"error":" — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_e9b5a850-3da-infra-qa)
- 2026-12-12 · QA keeps finding: commerce:site-payment-unwired:starter:/pricing/ — the pricing page sells the "starter" plan but has no checkout link for it: give that plan's call to action <a href="/api/pay/checkout?plan=starter" data — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_e9b5a850-3da-infra-qa)
- 2026-12-12 · QA keeps finding: site-outcome:payment-webhook: POST /api/pay/webhook answered 404; the site sells, and its Worker takes the provider's webhook there (verify the signature with Waffo's own webhook public key for the envi — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_e9b5a850-3da-infra-qa)
- 2026-12-12 · QA keeps finding: site-outcome:checkout-manage-missing: the site sells a subscription and its pricing page offers no way to manage or cancel it, on the page or in its menus (a control marked data-shipsite-billing-portal  — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_e9b5a850-3da-infra-qa)
- 2026-12-11 · 设计合同的 components 字段验证器反复拒绝多种字段命名及内容；需下一轮先读完整检查器要求或新草案后重写该字段，不要继续叠加同义键。 — why: 多轮 check_design 在组件描述齐全后仍原样报告七种控件均缺失，当前保存合同含重复键，未能通过。 (from run_2fd3d8f2-405)
- 2026-12-11 · QA keeps finding: route-1:jtbd-e2e-failed:tool-spec:room-photo-compare:sample:mark-and-compare:acceptance_failed:room-photo-compare:mark-and-compare: click "@primary": #0 stayed disabled for 11s — the control never becam — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_a2ec6852-af9)
- 2026-12-06 · 首页草图手机选文件按钮从468像素开始，且就绪态误将图库照片当访客结果；构建必须把选文件移至首屏上半部、只用用户上传照片作为结果，并移除重复主按钮。 — why: 首屏渲染实测；冻结文案明确不生成替换图，图库照片只能作为正文情境图。 (from run_ed502892-78d)
- 2026-12-05 · 冻结首页明确只提供原照框选、同图对照，不生成替换图；关于页方法段却声称显示家具概念替换。设计和实现不得把框选画成生成结果，须在构建前纠正该句。 — why: copy-freeze 首页 heroText、comparison-examples 与 /about/ method-and-limits 直接冲突，且 PRD 禁止未验证替换。 (from run_71090d00-07a-design)

## Lessons
- 2026-12-12 · Free-first launch state prohibits checkout controls even when pricing contract includes proposed prices; report planned prices as unavailable, not purchasable. — why: Current launch truth says payment setup is not connected, while pricing contract includes future offers. (from run_fb1cd948-7ff)
- 2026-12-11 · The RoomPhotoTool already records task_start and task_complete through trackEvent; confirm existing interaction flow before adding duplicate analytics calls. — why: Review of compare() showed helper calls at start and immediately when the result is produced; duplicate instrumentation would double-count. (from run_51fa2dab-218)
- 2026-12-11 · The comparison canvas must use the visitor's actual decoded photo and visibly represent the selection marker; never fake pixels to satisfy a canvas-change probe. — why: Synthetic changes to a 1×1 sample image did not fix the acceptance check; decode the sample properly and verify comparison behavior in a real browser. (from run_6b7b88e4-bde)
- 2026-12-11 · 设计检查器未识别 design_system.components 中以空格命名的字段；需从准确 schema 读取标准键名并用机器字段提交，不能把失败字段重复改写成自然语言。 — why: 本轮两次检查都返回相同控件规范缺失；添加组件对象仍未过门，不能进入首页绘制。 (from run_45dc4f78-8fe)
- 2026-12-06 · 共享联系表单在首页与联系页都必须把真正提交按钮标为 data-jtbd-action，不能只标表单容器。 — why: 两条路由已有 contact-message 表面，但验收探针均找不到 Send message 动作而超时；确认必须等服务端接受后才显示。 (from run_c40345f7-0e9-infra-qa)
