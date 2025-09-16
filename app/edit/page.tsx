"use client";

import React, { useState, useEffect, useRef, Usable } from "react";
import { render } from "@react-email/render";
import { v4 as uuidv4 } from "uuid";
import { SectionData } from "@/lib/types";
import { SimpleLayout } from "@/emails/simpleText";
import { HeaderContentFooterLayout } from "@/emails/headerContentFooter";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { TbArrowDown, TbArrowUp, TbCalendarClock, TbLogout, TbPlus, TbTrash } from "react-icons/tb";
import { BiSave } from "react-icons/bi";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DateTimePicker } from "@/components/ui/datetime-picker";
import Link from "next/link";
import EmailEditor from "@/components/ui/rich-text";

type Newsletter = {
  id: string;
  subject: string;
  header?: string;
  sections: SectionData[];
  layout: "simple" | "header-content-footer";
  status: "draft" | "scheduled";
  scheduledAt?: Date;
};

export default function NewsletterBuilder({ searchParams }: { searchParams: Usable<unknown> }) {
  const router = useRouter();
  const params = React.use(searchParams) as Record<string, any>;
  const id = params?.id;
  const [subject, setSubject] = useState("");
  const [header, setHeader] = useState('Your heading here...');
  const [sections, setSections] = useState<SectionData[]>([
    { id: uuidv4(), content: "Start writing here..." },
  ]);
  const [layout, setLayout] = useState<"simple" | "header-content-footer">("simple");
  const [status, setStatus] = useState<"draft" | "scheduled">("draft");
  const [scheduledAt, setScheduledAt] = useState<Date | undefined>(undefined);
  const [previewHtml, setPreviewHtml] = useState("");
  const [saved, setSaved] = useState<Newsletter[]>([]);
  const [isDraftOpen, setIsDraftOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Load saved newsletters
  useEffect(() => {
    const data = localStorage.getItem("newsletters");
    let newsletters: Newsletter[];
    if (data) {
      setSaved(JSON.parse(data));
      newsletters = JSON.parse(data);

      if (id) {
        const current = newsletters.find(e => e.id === id)
        setSubject(current?.subject ?? '');
        setLayout(current?.layout ?? 'simple');
        setHeader(current?.header ?? '');
        setSections(current?.sections ?? []);
      }
    }
  }, []);
  

  const handleRender = async () => {  
    const layoutComponent =
      layout === "simple" ? (
        <SimpleLayout sections={sections} />
      ) : (
        <HeaderContentFooterLayout header={header} sections={sections} />
      );
    const html = await render(layoutComponent);
    setPreviewHtml(html);
  };

  // Live preview
  useEffect(() => {
    const handler = setTimeout(() => handleRender(), 500);

    return () => clearTimeout(handler);
  }, [subject, sections, layout, header]);

  // Save
  const handleSave = () => {
    if (!subject) {
      toast.error('The newsletter subject is missing');
      return;
    }
    const newsletter: Newsletter = {
      id: uuidv4(),
      subject,
      sections,
      layout,
      status,
      scheduledAt: status === "scheduled" ? scheduledAt : undefined,
      header,
    };
    if (id) {
      // just update the saved value with the update newsletter
      const indexOfItem = saved.findIndex((item) => item.id === id);
      if (indexOfItem !== -1) {
        const updated = [...saved];
        updated[indexOfItem] = newsletter;
        setSaved(updated);
        localStorage.setItem("newsletters", JSON.stringify(updated));
      }
    } else {
      const updated = [...saved, newsletter];
      setSaved(updated);
      localStorage.setItem("newsletters", JSON.stringify(updated));
    }
    setIsDraftOpen(false);
    setIsScheduleOpen(false);
    toast.success(status === "scheduled" ? 'Newsletter Scheduled' : 'Draft saved');
    router.push('/')
  };

  // Section actions
  const addSection = () => {
    setSections([...sections, { id: uuidv4(), content: "" }]);
    setTimeout(() => {
      if (scrollAreaRef.current) {
        scrollAreaRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 200);
  };
  const removeSection = (id: string) => setSections(sections.filter((s) => s.id !== id));
  const updateSection = (id: string, value: string) =>
    setSections(sections.map((s) => (s.id === id ? { ...s, content: value } : s)));
  const moveSection = (i: number, dir: "up" | "down") => {
    const newSections = [...sections];
    const target = dir === "up" ? i - 1 : i + 1;
    if (target < 0 || target >= sections.length) return;
    [newSections[i], newSections[target]] = [newSections[target], newSections[i]];
    setSections(newSections);
  };

  return (
    <div className="flex gap-6 p-6 h-[calc(100vh-50px)]">
      {/* Left Editor */}
      <div className="flex flex-col gap-4 w-1/3 min-w-[490px]">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Edit Newsletter</h2>
          <Link href="/" className="text-sm font-medium flex items-center gap-1">
            <TbLogout />
            Exit
          </Link>
        </div>

        <div  className="">
          <Label className="block text-sm font-medium text-gray-700 mb-2">Subject Line</Label>
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            placeholder="Enter newsletter subject..."
          />
        </div>

        {/* Layout */}
        <div className="">
          <Label className="block text-sm font-medium text-gray-700 mb-2">
            Layout
          </Label>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              onClick={() => setLayout('simple')}
              className={`p-3 border rounded text-center ${
                layout === 'simple'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              Simple Text
            </Button>
            <Button
              variant="outline"
              onClick={() => setLayout('header-content-footer')}
              className={`p-3 border rounded text-center ${
                layout === 'header-content-footer'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              Header + Content + Footer
            </Button>
          </div>
        </div>

        {layout === 'header-content-footer' ? (
          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-2">Header</Label>
            <Input
              value={header}
              onChange={(e) => setHeader(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder="Enter an heading text"
            />
          </div>
        ) : null}

        {/* Sections */}
        <div>
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium text-gray-700">
              Content Sections
            </Label>
            <Button
              variant="ghost"
              size="sm"
              onClick={addSection}
              className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700 text-sm"
            >
              <TbPlus className="w-4 h-4" />
              Add Section
            </Button>
          </div>
          <div className="max-h-[calc(100vh-480px)] overflow-y-auto">
            {sections.map((s, i) => (
              <div key={s.id} className="border rounded p-2 mb-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-gray-700">
                    {`Section ${i+1}`}
                  </Label>
                  <div className="flex gap-1 text-sm">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => moveSection(i, "up")}
                      disabled={i === 0}
                    >
                      <TbArrowUp />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => moveSection(i, "down")}
                      disabled={i === sections.length - 1}
                    >
                      <TbArrowDown />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSection(s.id)}
                      disabled={sections.length === 1}
                    >
                      <TbTrash className="text-destructive"/>
                    </Button>
                  </div>
                </div>
                <EmailEditor
                  initialContent={sections[i].content ?? ''}
                  onChange={(_, markdown) => updateSection(s.id, markdown)}
                />
              </div>
            ))}
            <div ref={scrollAreaRef} />
          </div>
        </div>

        {/* Status */}
        <div className="flex items-center justify-end gap-2">
          <Dialog open={isDraftOpen} onOpenChange={setIsDraftOpen}>
            <DialogTrigger className="flex items-center gap-1 px-2 py-1 bg-gray-500 rounded text-base text-white font-medium cursor-pointer" onClick={() => setStatus('draft')}>
              <BiSave className="w-4 h-4 min-w-4 min-h-4 text-base"/> 
              Draft
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Save newsletter as a draft?</DialogTitle>
                <DialogDescription>
                  You can come back later to finish and schedule this newletter.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose>
                  Cancel
                </DialogClose>
                <Button onClick={handleSave}>Draft</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog open={isScheduleOpen} onOpenChange={setIsScheduleOpen}>
            <DialogTrigger className="flex items-center gap-1 px-2 py-1 border border-border rounded text-base font-medium cursor-pointer" onClick={() => setStatus('scheduled')}>
              <TbCalendarClock className="w-4 h-4 min-w-4 min-h-4 text-base"/> 
              Schedule
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Schedule Newsletter</DialogTitle>
                <DialogDescription>
                  When should we send this out?
                </DialogDescription>
              </DialogHeader>
              <DateTimePicker onChange={(date) => setScheduledAt(date)} defaultToNow disablePastDates/>
              <DialogFooter>
                <DialogClose>
                  Cancel
                </DialogClose>
                <Button onClick={handleSave} disabled={!scheduledAt}>Schedule</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Right Preview */}
      <div className="w-2/3 border rounded bg-white">
        <h3 className="p-2 font-semibold">Live Preview</h3>
        <iframe srcDoc={previewHtml} className="w-full h-[80vh] border-0" />
      </div>
    </div>
  );
}
