# Mockups — design reference

Two complementary formats. Use the right one for the job:

- **`school-app-v1.html`** — the bundled design export. The **source of truth for copy,
  design tokens, exact strings (FR / Lao / EN), field labels and data values.** It's a
  self-contained bundle (fonts/assets inline); open it in a browser, or decode the
  `__bundler/template` block for the raw markup. Use this when you need *exactly* what a
  label says or *exactly* which token a color is.
- **`mockup_png/`** — per-screen PNG exports. The **glanceable visual reference** for layout,
  spacing and hierarchy. Use these when building a screen's structure.

Together: PNG for *how it looks*, HTML for *what it says / which token*.

## Screen index (parent app)

| File | Screen | Phase |
|---|---|---|
| `mockup_png/homescreen_sign_up_page.png` | Onboarding — welcome / invitation code | 2 |
| `mockup_png/homescreen_sign_up_page_confirm.png` | Onboarding — verify + confirm pre-attached children | 2 |
| `mockup_png/homescreen_logged_in_app.png` | Parent feed (Fil) | 3 |
| `mockup_png/post_page.png` | Post detail | 3 |
| `mockup_png/post_page_with_chat_box.png` | Post detail + Q&A thread | 5 |
| `mockup_png/post_page_poll_example.png` | Poll detail / vote | 5 |
| `mockup_png/notification_page.png` | Notifications center (Notifs) | 4 |
| `mockup_png/profil_page.png` | Profile — account & privacy | 2 / 7 |

## Screen index (admin console)

| File | Screen | Phase |
|---|---|---|
| `mockup_png/admin_dashboard.png` | Tableau de bord — to-handle + live activity | 6 |
| `mockup_png/create_new_post.png` | Composer — type, targeting, content | 3 |
| `mockup_png/create_new_post_bottom.png` | Composer — attachments, options, send | 3 |
| `mockup_png/admin_posts.png` | Posts — overview & trends | 6 |
| `mockup_png/admin_posts_bottom.png` | Posts — history table | 6 |
| `mockup_png/post_analytics.png` | Post analytics — reach funnel | 6 |
| `mockup_png/post_analytics_bottom.png` | Post analytics — per-class + follow-up | 6 |
| `mockup_png/families.png` | Familles — table, states, filters | 6 |
| `mockup_png/families_parent_page.png` | Family detail — edit, children, account | 6 |

## Convention for new PNGs

One PNG per screen, `snake_case` name describing the screen. Drop them in `mockup_png/` and
add a row above.
