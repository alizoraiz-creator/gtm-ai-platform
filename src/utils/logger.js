import { config } from '../config/index.js';

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };

function shouldLog(level) {
  return (LEVELS[level] ?? 2) <= (LEVELS[config.logLevel] ?? 2);
}

export const logger = {
  error: (msg, meta) => shouldLog('error') && console.error(format('error', msg, meta)),
  warn: (msg, meta) => shouldLog('warn') && console.warn(format('warn', msg, meta)),
  info: (msg, meta) => shouldLog('info') && console.log(format('info', msg, meta)),
  debug: (msg, meta) => shouldLog('debug') && console.debug(format('debug', msg, meta)),
};

function format(level, msg, meta) {
  const base = `[${new Date().toISOString()}] [${level.toUpperCase()}] ${msg}`;
  return meta ? `${base} ${JSON.stringify(meta)}` : base;
}
