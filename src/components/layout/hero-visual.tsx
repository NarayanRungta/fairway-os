"use client";

import { motion } from "framer-motion";

export function HeroVisual() {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-[var(--border)]/60 bg-[linear-gradient(140deg,#edf4e4_0%,#d6e7d0_45%,#eef3ea_100%)] p-6 shadow-[0_30px_80px_rgba(17,79,48,.16)]">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="absolute inset-x-8 top-8 h-28 rounded-3xl border border-white/55 bg-white/65 backdrop-blur-md"
      />
      <motion.div
        initial={{ opacity: 0, x: -18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.15, duration: 0.6 }}
        className="absolute left-8 top-44 h-28 w-[52%] rounded-3xl border border-white/55 bg-white/65 backdrop-blur-md"
      />
      <motion.div
        initial={{ opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.22, duration: 0.6 }}
        className="absolute right-8 top-44 h-28 w-[36%] rounded-3xl border border-white/55 bg-white/65 backdrop-blur-md"
      />
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28, duration: 0.6 }}
        className="absolute inset-x-8 bottom-8 h-32 rounded-3xl border border-white/55 bg-white/65 backdrop-blur-md"
      />

      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute right-[11%] top-[16%] h-4 w-4 rounded-full bg-[var(--primary)] shadow-[0_0_0_8px_rgba(20,94,55,.12)]"
      />
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
        className="absolute left-[16%] bottom-[20%] h-3 w-3 rounded-full bg-[#b97f32] shadow-[0_0_0_7px_rgba(185,127,50,.14)]"
      />
      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
        className="absolute right-[28%] bottom-[30%] h-2.5 w-2.5 rounded-full bg-[#276a45] shadow-[0_0_0_6px_rgba(39,106,69,.14)]"
      />
    </div>
  );
}
