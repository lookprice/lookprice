import React from "react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export interface SuperAdminModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export const SuperAdminModalShell: React.FC<SuperAdminModalShellProps> = ({ isOpen, onClose, children }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white p-6 rounded-2xl max-w-lg w-full relative max-h-[90vh] overflow-y-auto"
        >
          <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10">
            <X className="h-5 w-5" />
          </button>
          {children}
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);
