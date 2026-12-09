"use client";

import { motion } from "framer-motion";

/**
 * Fades each page in on navigation. Opacity only: a transform or filter here
 * would become the containing block for position:fixed children (toasts,
 * mobile nav, watermark) and break them.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  );
}
