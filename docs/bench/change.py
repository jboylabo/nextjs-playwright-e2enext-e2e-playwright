import sys,re
p='src/app/page.tsx'; s=open(p).read()
def rep(old,new):
    global s
    assert s.count(old)==1,(old,s.count(old)); s=s.replace(old,new)
if sys.argv[1]=='label':
    assert len(re.findall(r'\n\s*確認へ進む\n',s))==1
    s=re.sub(r'(\n\s*)確認へ進む\n',r'\1内容を確認する\n',s)
else:
    rep('email: string;\n  phone: string;\n  tripType','email: string;\n  phone: string;\n  emergencyContact: string;\n  tripType')
    rep('email: "", phone: "",\n','email: "", phone: "", emergencyContact: "",\n')
    rep('"email", "phone"],','"email", "phone", "emergencyContact"],')
    rep('  if (f.tripType === "domestic") {\n    if (!f.prefecture)','  if (!f.emergencyContact.trim()) e.emergencyContact = "緊急連絡先を入力してください";\n\n  if (f.tripType === "domestic") {\n    if (!f.prefecture)')
    i=s.index('<section id="trip"'); j=s.rindex('</section>',0,i); k=s.rindex('</div>',0,j)
    s=s[:k]+'''  <div>
                  <label htmlFor="emergencyContact" className={labelText}>緊急連絡先 <Required /></label>
                  <input {...text("emergencyContact")} placeholder="090-0000-0000" className={control} />
                  <FieldError id="emergencyContact" message={errors.emergencyContact} />
                </div>
              '''+s[k:]
open(p,'w').write(s)
