# The part of old-resumes.mjs that needs Python: files from ReportLab and python-docx, locked copies, plain text.
import json
from docx import Document
from docx.shared import Pt
from pypdf import PdfReader, PdfWriter
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, ListFlowable, ListItem, Table
R = json.load(open('out/old/resume.json', encoding='utf8')); D = 'out/old/'; E = R['education'][0]
S = getSampleStyleSheet(); N, H = S['Normal'], S['Heading2']; F = [Paragraph(R['name'], S['Title']), Paragraph(R['headline'], N), Paragraph(' • '.join([R['email'], R['location'], 'example.com/mira']), N), Paragraph('Summary', H), Paragraph(R['summary'], N), Paragraph('Work History', H)]
for j in R['work']: F += [Table([[Paragraph(f"<b>{j['role']}</b> at {j['company']}", N), f"{j['start']} - {j['end']}"]], colWidths=[360, 110]), ListFlowable([ListItem(Paragraph(b, N)) for b in j['bullets']], bulletType='bullet')]
F += [Paragraph('Education', H), Paragraph(f"{E['degree']}, {E['school']}, 2012 - 2016", N), Paragraph('Skills', H), Paragraph(' | '.join(R['skills']), N)]
SimpleDocTemplate(D + 'reportlab.pdf', pagesize=letter).build(F)
for n, algo, user in (('open-rc4', 'RC4-128', ''), ('open-aes', 'AES-128', ''), ('locked', 'AES-128', 'secret')):
    w = PdfWriter(clone_from=PdfReader(D + 'reportlab.pdf')); w.encrypt(user, 'owner', algorithm=algo); w.write(D + n + '.pdf')
def word(f, table):
    d = Document(); d.add_heading(R['name'], 0); d.add_paragraph(R['headline']); d.add_paragraph(f"{R['email']} | {R['location']} | example.com/mira"); d.add_heading('Summary', 1); d.add_paragraph(R['summary']); d.add_heading('Experience', 1)
    for j in R['work']:
        if table: t = d.add_table(rows=1, cols=2); t.cell(0, 0).paragraphs[0].add_run(j['role'] + ', ' + j['company']).bold = True; t.cell(0, 1).text = f"{j['start']} – {j['end']}"
        else: p = d.add_paragraph(); p.add_run(j['role']).bold = True; p.add_run(f" | {j['company']}\t{j['start']} – {j['end']}")
        for b in j['bullets']: d.add_paragraph(b, style='List Bullet')
    d.add_heading('Education', 1); d.add_paragraph(f"{E['degree']}, {E['school']}\t2012 – 2016"); d.add_heading('Skills', 1); d.add_paragraph(', '.join(R['skills'])); d.save(D + f)
word('word.docx', False); word('word-table.docx', True)
open(D + 'plain.txt', 'w', encoding='utf8').write('\n'.join([R['name'], R['headline'], R['email'], R['location'], 'example.com/mira', '', 'SUMMARY', R['summary'], '', 'EXPERIENCE'] + sum([[f"{j['role']}, {j['company']}", f"{j['start']} - {j['end']}"] + ['- ' + b for b in j['bullets']] + [''] for j in R['work']], []) + ['EDUCATION', f"{E['degree']}, {E['school']}", '2012 - 2016', '', 'SKILLS', ', '.join(R['skills'])]))
