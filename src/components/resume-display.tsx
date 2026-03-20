
'use client';

import { jsPDF } from 'jspdf';
import { Button } from '@/components/ui/button';
import { Download, ArrowLeft } from 'lucide-react';
import type { FormatResumeOutput } from '@/ai/flows/format-resume';

type ResumeDisplayProps = {
  resumeData: FormatResumeOutput;
  onReset: () => void;
};

export function ResumeDisplay({ resumeData, onReset }: ResumeDisplayProps) {

  const handleDownload = () => {
    const doc = new jsPDF('p', 'pt', 'a4');
    const isModern = resumeData.template === 'modern';
    const primaryColor = '#0EA5E9'; // Tailwind's sky-500

    const bodyFont = isModern ? 'helvetica' : 'times';
    const headingFont = isModern ? 'helvetica' : 'times';
    
    let y = 40;
    const margin = 40;
    const pageWidth = doc.internal.pageSize.getWidth();
    const usableWidth = pageWidth - margin * 2;

    const addSectionTitle = (title: string) => {
      if (y > 780) {
        doc.addPage();
        y = 40;
      }
      doc.setFont(headingFont, 'bold');
      doc.setFontSize(isModern ? 11 : 10);
      doc.setTextColor(isModern ? primaryColor : '#374151');
      doc.text(title.toUpperCase(), margin, y);
      y += 15;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(isModern ? 1.5 : 0.5);
      doc.line(margin, y - 8, isModern ? 120 : pageWidth - margin, y - 8);
      y += 10;
    };

    const addBodyText = (text: string | undefined, preformatted = false) => {
      if (!text) return;

      doc.setFont(bodyFont, 'normal');
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);

      if (preformatted) {
        const lines = text.split('\n');
        lines.forEach(line => {
             if (y > 800) {
                doc.addPage();
                y = 40;
            }
            const splitLines = doc.splitTextToSize(line, usableWidth);
            doc.text(splitLines, margin, y, { lineHeightFactor: 1.5 });
            y += splitLines.length * 10 * 1.5;
        });

      } else {
        const dummyDiv = document.createElement('div');
        dummyDiv.innerHTML = text;

        const processNode = (node: Node) => {
          if (y > 800) {
            doc.addPage();
            y = 40;
          }

          if (node.nodeType === Node.TEXT_NODE) {
            const lines = doc.splitTextToSize(node.textContent || '', usableWidth);
            doc.text(lines, margin, y, { lineHeightFactor: 1.5 });
            y += lines.length * 10 * 1.5;
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as HTMLElement;
             if (element.tagName === 'P') {
              const pText = element.innerHTML;
              if(element.querySelector('b')) {
                doc.setFont(bodyFont, 'bold');
              }
              const pLines = doc.splitTextToSize(pText.replace(/<br\s*\/?>/gi, '\n').replace(/<\/?b>/g, ''), usableWidth);
              doc.text(pLines, margin, y, { lineHeightFactor: 1.5 });
              doc.setFont(bodyFont, 'normal');
              y += pLines.length * 10 * 1.5 + 5;
            }
            else if (element.tagName === 'UL') {
              y += 5;
              Array.from(element.children).forEach(childNode => {
                processNode(childNode);
              });
              y += 5;
            } else if (element.tagName === 'LI') {
              const bullet = '\u2022';
              const liText = element.textContent || '';
              const lines = doc.splitTextToSize(liText, usableWidth - 15);
              doc.text(`${bullet} `, margin + 5, y);
              doc.text(lines, margin + 15, y, { lineHeightFactor: 1.5 });
              y += lines.length * 10 * 1.5;
            } else {
              Array.from(element.childNodes).forEach(childNode => {
                processNode(childNode);
              });
            }
          }
        };
        
        Array.from(dummyDiv.childNodes).forEach(childNode => {
            processNode(childNode)
            y += 5; // Space between entries
        });
      }
      y += 10;
    };
    
    // Header
    const name = resumeData.name || 'Your Name';
    doc.setFont(headingFont, 'bold');
    doc.setFontSize(isModern ? 36 : 28);
    doc.setTextColor(isModern ? primaryColor : '#111827');
    doc.text(name, pageWidth / 2, y, { align: 'center' });
    y += isModern ? 35 : 25;

    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(10);
    const contactInfo = `${resumeData.email} | ${resumeData.phone}${resumeData.linkedinUrl ? ` | ${resumeData.linkedinUrl}` : ''}`;
    doc.setTextColor(71, 85, 105);
    doc.text(contactInfo, pageWidth / 2, y, { align: 'center' });
    y += 40;

    addSectionTitle('Summary');
    addBodyText(resumeData.summary);

    addSectionTitle('Skills');
    addBodyText(resumeData.formattedSkills, true);

    addSectionTitle('Experience');
    addBodyText(resumeData.formattedExperience);

    addSectionTitle('Projects');
    addBodyText(resumeData.formattedProjects);
    
    addSectionTitle('Education');
    addBodyText(resumeData.formattedEducation, true);


    const safeName = name.replace(/\s/g, '_');
    const fileName =
      resumeData.template === 'classic'
        ? `${safeName}_classic.pdf`
        : `${safeName}_Resume.pdf`;
    doc.save(fileName);
  };

  const ResumeTemplate = resumeData.template === 'modern' ? ModernResume : ClassicResume;

  return (
     <div className="max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Your Resume is Ready!</h1>
          <p className="text-muted-foreground">Review your AI-generated resume below. You can go back or download it as a PDF.</p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button variant="outline" onClick={onReset}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Start Over
          </Button>
          <Button onClick={handleDownload} className="shadow-lg shadow-primary/30">
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>
       <div className="bg-white rounded-xl shadow-2xl overflow-hidden">
          <ResumeTemplate resumeData={resumeData} />
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="text-xs font-bold uppercase tracking-widest text-gray-600 mb-3 border-b-2 border-gray-200 pb-2">{title}</h3>
      <div className="text-gray-700 text-sm leading-relaxed prose prose-sm max-w-none prose-p:mb-2 prose-ul:list-disc prose-li:ml-4">{children}</div>
    </div>
  );
}

function SectionModern({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="mb-8">
            <h3 className="font-bold text-lg text-primary mb-3 border-b-2 border-primary pb-2 tracking-wide">{title}</h3>
            <div className="text-gray-600 leading-relaxed prose prose-sm max-w-none prose-p:mb-2 prose-ul:list-disc prose-li:ml-4">{children}</div>
        </div>
    );
}

function ClassicResume({ resumeData }: { resumeData: FormatResumeOutput }) {
  return (
    <div className="p-10 md:p-14 space-y-8 bg-white text-gray-800 font-serif">
      <div className="text-center pb-6 border-b-2 border-gray-300">
        <h1 className="text-4xl font-bold tracking-wider text-gray-900">{resumeData.name}</h1>
        <p className="text-gray-600 mt-2 text-sm">{resumeData.email} | {resumeData.phone}{resumeData.linkedinUrl && ` | ${resumeData.linkedinUrl}`}</p>
      </div>
      <div className="space-y-4">
        <Section title="Summary">
          <div dangerouslySetInnerHTML={{ __html: resumeData.summary || '' }} />
        </Section>
        <Section title="Skills">
           <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: resumeData.formattedSkills || '' }} />
        </Section>
        <Section title="Experience">
          <div dangerouslySetInnerHTML={{ __html: resumeData.formattedExperience || '' }} />
        </Section>
        <Section title="Projects">
          <div dangerouslySetInnerHTML={{ __html: resumeData.formattedProjects || '' }} />
        </Section>
        <Section title="Education">
           <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: resumeData.formattedEducation || '' }} />
        </Section>
      </div>
    </div>
  );
}


function ModernResume({ resumeData }: { resumeData: FormatResumeOutput }) {
  return (
    <div className="bg-white text-gray-800 font-body">
      <header className="p-10 md:p-12 bg-gray-50/70 text-center">
         <h1 className="text-5xl font-extrabold text-primary tracking-tight">
          {resumeData.name}
        </h1>
        <p className="text-muted-foreground mt-3 text-base">{resumeData.email} | {resumeData.phone}{resumeData.linkedinUrl && ` | ${resumeData.linkedinUrl}`}</p>
      </header>
       <div className="p-10 md:p-12 grid grid-cols-3 gap-12">
            <div className="col-span-2">
                <SectionModern title="Experience">
                    <div dangerouslySetInnerHTML={{ __html: resumeData.formattedExperience || '' }} />
                </SectionModern>
                <SectionModern title="Projects">
                    <div dangerouslySetInnerHTML={{ __html: resumeData.formattedProjects || '' }} />
                </SectionModern>
            </div>
            <div className="col-span-1">
                <SectionModern title="Summary">
                    <div dangerouslySetInnerHTML={{ __html: resumeData.summary || '' }} />
                </SectionModern>
                <SectionModern title="Skills">
                    <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: resumeData.formattedSkills || '' }} />
                </SectionModern>
                <SectionModern title="Education">
                    <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: resumeData.formattedEducation || '' }}/>
                </SectionModern>
            </div>
      </div>
    </div>
  );
}

    