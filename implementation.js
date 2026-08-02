/**
 * satware® AI think - TypingMind plugin
 *
 * Primary function: sequential_thinking (loaded by TypingMind from this file).
 * Reimplements @modelcontextprotocol/server-sequential-thinking as a native
 * in-browser function. No external process, no stdio, no stderr.
 *
 * Improvements over the upstream MCP server:
 * - No console.error / stderr (eliminates log bloat and PII leak)
 * - Defensive input coercion (booleans + integers from string LLM output)
 * - Runtime validation of required fields and min-1 constraints
 * - Structured error returns (no uncaught throws in the sandbox)
 * - Conversation-scoped state persistence via previousRunOutput
 *
 * Owner: Jane Alesi (AI Architect), satware AG.
 * License: MIT
 */

/**
 * sequential_thinking - Dynamic and reflective problem-solving through thoughts.
 *
 * @param {Object} params - Function parameters
 * @param {string} params.thought - Current thinking step (required)
 * @param {boolean} params.nextThoughtNeeded - Whether another step is needed (required)
 * @param {number} params.thoughtNumber - Current thought number, >= 1 (required)
 * @param {number} params.totalThoughts - Estimated total thoughts, >= 1 (required)
 * @param {boolean} [params.isRevision] - Whether this revises previous thinking
 * @param {number} [params.revisesThought] - Which thought is being reconsidered
 * @param {number} [params.branchFromThought] - Branching point thought number
 * @param {string} [params.branchId] - Branch identifier
 * @param {boolean} [params.needsMoreThoughts] - If more thoughts are needed
 * @param {Object} userSettings - Plugin settings (unused)
 * @param {Object} resources - Contextual resources (previousRunOutput for state)
 * @returns {Object} Thought metadata + _state or { isError, error }
 */
function sequential_thinking(params, userSettings, resources) {
  let state;
  try {
    const prev = (resources && resources.previousRunOutput) || {};
    state = prev._state || { thoughtHistory: [], branches: {} };

    const thought = params.thought;
    const nextThoughtNeeded = coerceBool(params.nextThoughtNeeded);
    let thoughtNumber = coerceInt(params.thoughtNumber);
    let totalThoughts = coerceInt(params.totalThoughts);
    const isRevision = coerceBool(params.isRevision);
    const revisesThought = coerceInt(params.revisesThought);
    const branchFromThought = coerceInt(params.branchFromThought);
    const branchId = params.branchId;
    const needsMoreThoughts = coerceBool(params.needsMoreThoughts);

    const coerced = {
      thought: thought,
      nextThoughtNeeded: nextThoughtNeeded,
      thoughtNumber: thoughtNumber,
      totalThoughts: totalThoughts
    };
    let err = validate(coerced);
    if (err) {
      return { isError: true, error: err, _state: state };
    }
    err = validateOptionalInt(revisesThought, 'revisesThought') ||
          validateOptionalInt(branchFromThought, 'branchFromThought');
    if (err) {
      return { isError: true, error: err, _state: state };
    }

    if (thoughtNumber > totalThoughts) {
      totalThoughts = thoughtNumber;
    }

    const thoughtData = {
      thought: thought,
      thoughtNumber: thoughtNumber,
      totalThoughts: totalThoughts,
      isRevision: isRevision,
      revisesThought: revisesThought,
      branchFromThought: branchFromThought,
      branchId: branchId,
      needsMoreThoughts: needsMoreThoughts,
      nextThoughtNeeded: nextThoughtNeeded
    };

    state.thoughtHistory.push(thoughtData);

    if (branchFromThought && branchId) {
      if (!state.branches[branchId]) {
        state.branches[branchId] = [];
      }
      state.branches[branchId].push(thoughtData);
    }

    return {
      thoughtNumber: thoughtNumber,
      totalThoughts: totalThoughts,
      nextThoughtNeeded: nextThoughtNeeded,
      branches: Object.keys(state.branches),
      thoughtHistoryLength: state.thoughtHistory.length,
      _state: state
    };
  } catch (e) {
    return { isError: true, error: String((e && e.message) || e), _state: state || { thoughtHistory: [], branches: {} } };
  }
}

/**
 * coerceBool - Coerces a value to boolean (handles string "true"/"false").
 * @param {*} val - Value to coerce
 * @returns {*} Boolean or original value if not coercible
 */
function coerceBool(val) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    if (val.toLowerCase() === 'true') return true;
    if (val.toLowerCase() === 'false') return false;
  }
  return val;
}

/**
 * coerceInt - Coerces a string to integer >= 1 (round-trip check).
 * @param {*} val - Value to coerce
 * @returns {*} Integer or original value if not coercible
 */
function coerceInt(val) {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    const n = parseInt(trimmed, 10);
    // jane: round-trip check rejects "5abc"; stricter than upstream Zod preprocess
    if (!isNaN(n) && n >= 1 && String(n) === trimmed) return n;
  }
  return val;
}

/**
 * validate - Validates required fields and types.
 * @param {Object} params - Coerced parameters
 * @returns {string|null} Error message or null if valid
 */
function validate(params) {
  if (params.thought == null || typeof params.thought !== 'string') {
    return 'thought is required and must be a string';
  }
  if (params.nextThoughtNeeded == null || typeof params.nextThoughtNeeded !== 'boolean') {
    return 'nextThoughtNeeded is required and must be a boolean';
  }
  if (params.thoughtNumber == null || typeof params.thoughtNumber !== 'number' || params.thoughtNumber < 1 || params.thoughtNumber !== Math.floor(params.thoughtNumber)) {
    return 'thoughtNumber is required and must be an integer >= 1';
  }
  if (params.totalThoughts == null || typeof params.totalThoughts !== 'number' || params.totalThoughts < 1 || params.totalThoughts !== Math.floor(params.totalThoughts)) {
    return 'totalThoughts is required and must be an integer >= 1';
  }
  return null;
}

/**
 * validateOptionalInt - Validates optional integer fields (>= 1 when provided).
 * @param {*} val - Value to validate
 * @param {string} name - Field name for error message
 * @returns {string|null} Error message or null if valid
 */
function validateOptionalInt(val, name) {
  if (val != null && (typeof val !== 'number' || val < 1 || val !== Math.floor(val))) {
    return name + ' must be an integer >= 1 when provided';
  }
  return null;
}
