import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  Loader2,
  CheckCircle,
  AlertCircle,
  Upload,
  FileText,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/PageHeader';
import { directAnalyzeCV } from '../lib/gemini';
import { localAnalyzeCV } from '../utils/localAnalyzer';
import {
  parseCVFile,
  retrieveRelevantCVChunks,
  type ImageAttachment,
} from '../utils/cvFileParser';

interface FoundSkill {
  name: string;
  evidence: string;
  suggested_level: number;
  confirmed: boolean;
}

const SAMPLE_DESC = `I developed a web-based Student Management System using Java, MySQL and HTML/CSS. 
The application includes user authentication (login/logout), full CRUD operations for student records, 
and database connectivity using JDBC. I also implemented a search feature and pagination. 
The project was managed with Git for version control. I deployed the application on a local Apache Tomcat server.

Additionally, I worked on a Python data analysis script that processes CSV files, generates summary statistics 
and creates visualizations using matplotlib.`;

export function CVAnalyzerPage() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [parsingFile, setParsingFile] = useState(false);
  const [skills, setSkills] = useState<FoundSkill[] | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const [uploadedFileName, setUploadedFileName] = useState('');
  const [fileKind, setFileKind] = useState<'pdf-text' | 'pdf-scanned' | 'image' | null>(null);
  const [fileInfo, setFileInfo] = useState('');
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [attachments, setAttachments] = useState<ImageAttachment[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const clearFile = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setUploadedFileName('');
    setFileKind(null);
    setFileInfo('');
    setImagePreviewUrl('');
    setAttachments([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFile = async (file: File) => {
    setParsingFile(true);
    setError('');
    setSkills(null);
    setSaved(false);
    clearFile();

    try {
      const parsed = await parseCVFile(file);
      setUploadedFileName(file.name);
      setFileKind(parsed.kind);
      setAttachments(parsed.attachments);

      if (parsed.kind === 'pdf-text') {
        setText(parsed.text);
        const { chunks, totalChunks } = retrieveRelevantCVChunks(parsed.text);
        setFileInfo(
          `PDF parsed (${parsed.pageCount} page${parsed.pageCount > 1 ? 's' : ''}) • Indexed ${totalChunks} section${totalChunks > 1 ? 's' : ''}, retrieved top ${chunks.length} skill chunks`
        );
      } else if (parsed.kind === 'image') {
        setImagePreviewUrl(URL.createObjectURL(file));
        setFileInfo('CV image ready for Gemini Vision OCR & skill extraction');
      } else {
        setFileInfo(
          `Scanned PDF (${parsed.pageCount} page${parsed.pageCount > 1 ? 's' : ''}) converted to image for Gemini Vision OCR`
        );
      }
    } catch (err: any) {
      setError(err.message || 'Could not read the uploaded file.');
    } finally {
      setParsingFile(false);
    }
  };

  const analyze = async () => {
    if (!text.trim() && attachments.length === 0) return;
    setLoading(true);
    setError('');
    setSkills(null);
    setSaved(false);

    try {
      const geminiResult = await directAnalyzeCV(text, attachments);
      if (geminiResult && geminiResult.skills) {
        if (!text.trim() && geminiResult.extracted_text) {
          setText(geminiResult.extracted_text);
        }
        setSkills(geminiResult.skills.map((s: any) => ({ ...s, confirmed: true })));
        return;
      }
      throw new Error('No skills returned');
    } catch (aiErr: any) {
      console.warn('Direct Gemini call fallback, trying edge function:', aiErr);
      try {
        if (!text.trim()) {
          throw new Error('Image/scanned CV requires live Gemini AI.');
        }
        const { data, error: fnError } = await supabase.functions.invoke('analyze-cv', {
          body: { text },
        });
        if (fnError) throw fnError;
        setSkills((data.skills || []).map((s: any) => ({ ...s, confirmed: true })));
      } catch (err: any) {
        console.warn('Using smart local CV analyzer fallback:', err.message);
        if (!text.trim() && attachments.length > 0) {
          setError('Image/scanned CV reading requires a working Gemini API key & internet connection.');
        } else {
          const localResult = localAnalyzeCV(text);
          setSkills(localResult.skills.map((s) => ({ ...s, confirmed: true })));
          if (localResult.skills.length === 0) {
            setError('No technical skills were detected in this text. Mention the languages/tools you used.');
          } else {
            setError('Live AI temporarily unavailable — extracted dynamically from your text.');
          }
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleConfirm = (index: number) => {
    if (!skills) return;
    const updated = [...skills];
    updated[index] = { ...updated[index], confirmed: !updated[index].confirmed };
    setSkills(updated);
  };

  const updateLevel = (index: number, level: number) => {
    if (!skills) return;
    const updated = [...skills];
    updated[index] = { ...updated[index], suggested_level: level };
    setSkills(updated);
  };

  const saveToProfile = async () => {
    if (!user || !skills) return;
    const confirmedSkills = skills.filter((s) => s.confirmed);
    if (confirmedSkills.length === 0) {
      setError('Confirm at least one skill before saving to your profile.');
      return;
    }

    const rows = confirmedSkills.map((s) => ({
      student_id: user.id,
      skill_name: s.name,
      level: s.suggested_level,
    }));

    for (const row of rows) {
      const { error: dbErr } = await supabase
        .from('student_skills')
        .upsert(row, { onConflict: 'student_id,skill_name' });
      if (dbErr) {
        setError(`Could not save to profile: ${dbErr.message}`);
        return;
      }
    }
    setSaved(true);
  };

  const canAnalyze = (text.trim().length > 0 || attachments.length > 0) && !loading && !parsingFile;

  return (
    <div>
      <PageHeader
        title="CV & Project Analyzer"
        subtitle="Upload your CV (PDF or Image) or paste your project description. AI retrieves skill evidence for your profile."
      />

      <div className="grid md:grid-cols-2 gap-6">
        {/* Input */}
        <div className="space-y-4">
          <div className="card p-5 space-y-4">
            {/* File Upload Zone */}
            <div>
              <label className="label">Upload CV (PDF or Image)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />

              {!uploadedFileName ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFile(file);
                  }}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-gray-300 hover:border-emerald-400 hover:bg-emerald-50/40'
                  }`}
                >
                  {parsingFile ? (
                    <div className="flex items-center justify-center gap-2 py-2 text-emerald-700 text-sm">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Reading CV document...
                    </div>
                  ) : (
                    <>
                      <Upload className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
                      <p className="text-sm font-medium text-gray-700">
                        Click or drag &amp; drop your CV here
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Supports PDF, PNG, JPG, WEBP
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div className="border border-emerald-200 bg-emerald-50/60 rounded-xl p-3 flex items-center gap-3">
                  {imagePreviewUrl ? (
                    <img
                      src={imagePreviewUrl}
                      alt="Uploaded CV preview"
                      className="w-12 h-12 rounded-lg object-cover border border-emerald-200 flex-shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                      {fileKind === 'image' ? (
                        <ImageIcon className="w-5 h-5 text-emerald-700" />
                      ) : (
                        <FileText className="w-5 h-5 text-emerald-700" />
                      )}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{uploadedFileName}</p>
                    <p className="text-xs text-emerald-700 truncate">{fileInfo}</p>
                  </div>
                  <button
                    type="button"
                    onClick={clearFile}
                    className="text-gray-400 hover:text-red-500 p-1"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Textarea */}
            <div>
              <label className="label">Your CV text or Project Description</label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="input resize-none h-56 text-sm"
                placeholder="Extracted PDF text appears here — or paste your CV / project description manually..."
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={analyze}
                disabled={!canAnalyze}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                {loading ? 'Analyzing...' : 'Extract Skills with AI'}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearFile();
                  setText(SAMPLE_DESC);
                }}
                className="btn-secondary text-sm"
              >
                Use Sample
              </button>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold text-amber-800 mb-1">Important Note</p>
                <p className="text-xs text-amber-700">
                  Mentioning a skill in your CV doesn't mean you're proficient at it.
                  AI retrieves <strong>evidence</strong> from your CV chunks/image only. Please review and confirm each skill honestly.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-1">Identified Skills</h2>

          {error && (
            <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs px-3 py-2 rounded-lg mb-4">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {!skills && !loading && (
            <div className="text-center py-16 text-gray-400">
              <Zap className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Upload a CV (PDF/Image) or enter a project description and click Analyze</p>
            </div>
          )}

          {loading && (
            <div className="text-center py-16">
              <Loader2 className="w-8 h-8 mx-auto animate-spin text-emerald-600 mb-3" />
              <p className="text-sm text-gray-500">AI is analyzing your CV evidence...</p>
            </div>
          )}

          {skills && !loading && (
            <>
              <p className="text-sm text-gray-500 mb-4">
                Found <span className="font-semibold text-gray-800">{skills.length} skills</span>.
                Confirm and adjust levels, then save to your profile.
              </p>

              <div className="space-y-3">
                {skills.map((skill, i) => (
                  <div
                    key={i}
                    className={`rounded-lg p-3 border transition-colors ${
                      skill.confirmed ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900">{skill.name}</span>
                          <button
                            onClick={() => toggleConfirm(i)}
                            className={`text-xs px-2 py-0.5 rounded-full border ${
                              skill.confirmed
                                ? 'bg-green-100 text-green-700 border-green-200'
                                : 'bg-gray-100 text-gray-500 border-gray-200'
                            }`}
                          >
                            {skill.confirmed ? '✓ Confirmed' : 'Unconfirmed'}
                          </button>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{skill.evidence}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-gray-500">Level:</span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((l) => (
                          <button
                            key={l}
                            onClick={() => updateLevel(i, l)}
                            className={`w-5 h-5 rounded-sm ${
                              l <= skill.suggested_level ? 'bg-emerald-500' : 'bg-gray-200'
                            } hover:opacity-80`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-gray-400">{skill.suggested_level}/5</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  onClick={saveToProfile}
                  disabled={saved}
                  className="btn-primary flex items-center gap-2"
                >
                  {saved && <CheckCircle className="w-4 h-4" />}
                  {saved ? 'Saved to Profile!' : 'Save to My Profile'}
                </button>
                {saved && (
                  <Link to="/profile" className="btn-secondary">View Profile →</Link>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
