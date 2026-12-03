// rule: motion-keyframe-times-mismatch
// verdict: pass

import { motion } from "framer-motion";

export const Pulse = () => (
  <motion.div
    animate={{ x: [0, 20], opacity: [0, 1, 0] }}
    transition={{ times: [0, 1], opacity: { times: [0, 0.3, 1] } }}
  />
);
