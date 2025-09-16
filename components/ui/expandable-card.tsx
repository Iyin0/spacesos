"use client";
import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useOutsideClick } from "@/hooks/use-outside-click";
import { Newsletter } from "@/lib/types";
import { render } from "@react-email/render";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card"
import { format } from 'date-fns';
import { TbCalendarClock, TbClock, TbEdit, TbLayout, TbSection } from "react-icons/tb";
import { BiSave } from "react-icons/bi";
import { SimpleLayout } from "@/emails/simpleText";
import { HeaderContentFooterLayout } from "@/emails/headerContentFooter";
import { cn } from "@/lib/utils";

export function ExpandableCard() {
  const [saved, setSaved] = useState<Newsletter[]>([]);
  const [active, setActive] = useState<(typeof saved)[number] | boolean | null>(
    null
  );
  const [previewHtml, setPreviewHtml] = useState("");
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);

  const handleRender = async () => { 
    if(!active || typeof active !== "object") return 
    const layoutComponent =
      active.layout === "simple" ? (
        <SimpleLayout sections={active.sections} />
      ) : (
        <HeaderContentFooterLayout header={active.header ?? ''} sections={active.sections} />
      );
    const html = await render(layoutComponent);
    setPreviewHtml(html);
  };

  // Live preview
  useEffect(() => {
    const handler = setTimeout(() => handleRender(), 500);

    return () => clearTimeout(handler);
  }, [active]);


  // Load saved newsletters
  useEffect(() => {
    const data = localStorage.getItem("newsletters");
    if (data) setSaved(JSON.parse(data));
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActive(false);
      }
    }

    if (active && typeof active === "object") {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active]);

  useOutsideClick(ref as React.RefObject<HTMLDivElement>, () => setActive(null));

  return (
    <>
      <AnimatePresence>
        {active && typeof active === "object" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 h-full w-full z-10"
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {active && typeof active === "object" ? (
          <div className="fixed inset-0  grid place-items-center z-[100]">
            <motion.button
              key={`button-${active.id}-${id}`}
              layout
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
              exit={{
                opacity: 0,
                transition: {
                  duration: 0.05,
                },
              }}
              className="flex absolute top-2 right-2 lg:hidden items-center justify-center bg-white rounded-full h-6 w-6"
              onClick={() => setActive(null)}
            >
              <CloseIcon />
            </motion.button>
            <motion.div
              layoutId={`card-${active.id}-${id}`}
              ref={ref}
              className="w-full max-w-[500px]  h-full md:h-fit md:max-h-[90%]  flex flex-col bg-white dark:bg-neutral-900 sm:rounded-3xl overflow-hidden"
            >
              <div>
                <div className="flex justify-between items-start p-4">
                  <div className="">
                    <motion.h3
                      layoutId={`title-${active.id}-${id}`}
                      className="font-bold text-neutral-700 dark:text-neutral-200 text-lg"
                    >
                      {active.subject}
                    </motion.h3>
                    <div className="flex gap-2 mt-1 mb-2 flex-wrap">
                  </div>
                  </div>

                  <motion.a
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    href={`/edit?id=${active.id}`}
                    className={cn("px-4 py-3 text-sm underline font-medium flex items-center gap-1", active.status === 'scheduled' && 'hidden')}
                  >
                    <TbEdit />
                    Edit
                  </motion.a>
                </div>
                <div className="pt-4 relative px-4">
                  <motion.div
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-neutral-600 text-base lg:text-base h-40 md:h-fit pb-10 flex flex-col items-start gap-4 overflow-auto dark:text-neutral-400 [mask:linear-gradient(to_bottom,white,white,transparent)] [scrollbar-width:none] [-ms-overflow-style:none] [-webkit-overflow-scrolling:touch]"
                  >
                    <iframe srcDoc={previewHtml} className="w-full h-[40vh] border-0" />
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
      {saved.length ? (
        <ul className="mx-auto w-full grid grid-cols-1 md:grid-cols-3 items-start gap-4">
          {saved.map((item) => (
            <motion.div
              layoutId={`card-${item.id}-${id}`}
              key={item.id}
              onClick={() => setActive(item)}
              className="p-4 flex flex-col cursor-pointer"
            >
              <Card>
                <CardTitle className="px-6">{item.subject}</CardTitle>
                <CardContent>
                  <CardDescription className="capitalize space-y-1">
                    <div className="flex items-center gap-1">
                      <TbLayout />
                      <p>{item.layout.split('-').join(' ')}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        {item.status === 'scheduled' ? (
                          <TbCalendarClock className="w-4 h-4 min-w-4 min-h-4 text-base"/>
                        ) : (
                          <BiSave className="w-4 h-4 min-w-4 min-h-4 text-base"/> 
                        )}
                        <p>{item.status}</p>
                      </div>
                      {item.scheduledAt ? (
                        <div className="flex items-center gap-1">
                          <TbClock />
                          <p>{format(item.scheduledAt, 'dd-M-yyyy')}</p>
                        </div>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1">
                      <TbSection />
                      <p>{`Number of sections: ${item.sections.length}`}</p>
                    </div>
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </ul>
      ) : (
        <div className="flex grow justify-center items-center h-[80vh]">
          You have no saved newsletter.
        </div>
      )}
    </>
  );
}

export const CloseIcon = () => {
  return (
    <motion.svg
      initial={{
        opacity: 0,
      }}
      animate={{
        opacity: 1,
      }}
      exit={{
        opacity: 0,
        transition: {
          duration: 0.05,
        },
      }}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 text-black"
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M18 6l-12 12" />
      <path d="M6 6l12 12" />
    </motion.svg>
  );
};
