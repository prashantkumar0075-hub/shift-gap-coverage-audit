from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM','/usr/bin/chromium'))
 for w in (360,1440):
  page=b.new_page(viewport={'width':w,'height':900})
  page.goto(Path('dist/index.html').resolve().as_uri())
  assert page.get_by_text('120 min uncovered').is_visible()
  field=page.get_by_label('Shift start, end')
  field.fill('09:00,14:00\n14:00,17:00')
  field.press('Tab')
  page.keyboard.press('Enter')
  assert page.get_by_text('Fully covered').is_visible()
  field.fill('19:00,08:00')
  assert page.get_by_text('Row 1:',exact=False).is_visible()
  assert page.locator('#bar').is_hidden()
  page.get_by_role('button',name='Example').click()
  assert page.get_by_text('Add cover at 15:00–17:00').is_visible()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print(w,'passed')
 b.close()
