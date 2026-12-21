# Lex Atlantis: Imperium — Improvement Opportunities

## Architecture & Code Quality

### High Priority
1. **Type Safety & Validation**
   - `types.ts`: Add comprehensive validation schemas for all `CampaignState`, `CombatState`, and `SaveSystem` types
   - Add TypeScript utility types (e.g., `Satisfies<T>`, `Pick<T, K>`) to enforce type contracts in game engines
   - Consider `zod` or `viest` for runtime schema validation on save/load boundaries

2. **Save System Refactoring**
   - **250+ field normalizers** in `saveSystem.ts` create massive complexity
   - Extract into a generic save system with schema migrations
   - Document migration paths for old saves
   - Consider `immer` for immutable updates

3. **Combat Engine Modularity**
   - `combatEngine.ts` is ~1700 lines of tightly coupled logic
   - Extract into domain-specific modules: `primeEngine`, `elementalEngine`, `combatResolution`, `arenaShow`
   - Add configuration-driven combat rules (JSON/YAML configs)

### Medium Priority
4. **LLM Integration Architecture**
   - `llmFailoverRouter.ts` and `llmReframe.ts` are excellent but could benefit from:
     - A unified `LLMService` abstraction
     - Better retry logic with exponential backoff
     - Streaming response handling for large context requests
   - Add LLM usage metrics (cost, latency, token counts)

5. **3D Rendering Decoupling**
   - Canvas components in `components/world3d/`, `scene3d/`, `citadel3d/` are tightly coupled
   - Extract game-state → rendering pipeline abstraction
   - Consider WebGL2/WebGPU for better performance
   - Add LOD (Level of Detail) system for complex scenes

6. **React 19 Features**
   - Enable React 19's `startTransition` for async operations (avoiding flash)
   - Use `useOptimistic` for combat actions to improve feel
   - Consider `React Server Components` for static game data

### Low Priority
7. **Code Organization**
   - Move `src/game/*.test.ts` closer to testable units (already done but could be stricter)
   - Consider extracting common utilities into `src/game/utils/`
   - Add TypeScript's `strictNullChecks` enforcement where possible

---

## Gameplay & Mechanics

### High Priority
8. **Dynamic Campaign Generation**
   - Use LLM to generate unique mission scenarios
   - Save/Load dynamic content (not just save slots)
   - Persistent campaign world state

9. **Player Progression Systems**
   - Expand beyond `polity`, `dinarii`, `units`
   - Add: skills, traits, reputation, faction relations
   - Consider RPG-style XP → skill tree

10. **AI & NPC Behavior**
    - Current AI is simple (closest target, basic movement)
    - Implement state machines: `Idle`, `Patrol`, `Aggro`, `Retreat`, `Attack`
    - Add behavior trees for complex interactions

### Medium Priority
11. **Political Economy**
    - Slavery, eugenics, beast breeding are core mechanics
    - Add more complex trade, resource management
    - Faction relations with cascading effects

12. **Combat Depth**
    - Add more abilities, synergies, counterplay
    - Add "setup" phases for power strikes
    - Add team composition bonuses/penalties

### Low Priority
13. **Quality of Life**
    - Add quick-save/quick-load with keyboard shortcuts
    - Add UI improvements (animations, tooltips)
    - Add "pause menu" for tactical combat

---

## Performance & Scalability

### High Priority
14. **Save/Load Optimization**
    - `saveSystem.ts` has massive state
    - Add incremental saves (autosave snapshots)
    - Add JSON export/import for backup
    - Consider WebAssembly for faster serialization

15. **Web Performance**
    - Add requestAnimationFrame optimization
    - Implement virtual DOM for large fight lists
    - Add lazy loading for 3D scenes

### Medium Priority
16. **LLM Caching**
    - Cache LLM responses for repeated questions
    - Implement "smart cache" (cache by semantic content)
    - Add rate limit dashboards

---

## Accessibility & UX

### High Priority
17. **Accessibility Features**
    - Add keyboard-only navigation
    - Add colorblind mode
    - Add screen reader support for combat logs

### Medium Priority
18. **Mobile Experience**
    - Add touch controls for tactical combat
    - Add responsive UI for smaller screens
    - Consider native mobile app wrapper (React Native)

---

## Technical Debt

### High Priority
19. **Documentation**
    - `DOCUMENTATION.md` exists but should be updated
    - Add inline code comments where logic is non-obvious
    - Generate API docs from types (OpenAPI/Swagger)

20. **Testing Coverage**
    - Current test coverage is limited
    - Add E2E tests for critical game paths
    - Add unit tests for save/load compatibility

### Medium Priority
21. **Error Handling**
    - Better error messages for players
    - Graceful degradation on LLM failures
    - Better logging for debugging

---

## Feature Ideas (Thematic)

22. **Imperium Expansion System**
    - Add new cities, territories
    - Add region-specific mechanics
    - Add map exploration

23. **Narrative System**
    - Add a branching story tree
    - Add "Architect" prophecies with consequences
    - Add "Council of Judges" rulings that change the world

24. **Cosmic Horror Elements**
    - Add sanity/insanity mechanics
    - Add "nightmare" dimensions
    - Add cosmic entities with unique abilities

---

## Implementation Roadmap

### Phase 1 (Stabilization)
- [ ] Fix save system scalability issues
- [ ] Add comprehensive unit tests
- [ ] Improve type safety across all engines

### Phase 2 (Mechanics Enhancement)
- [ ] Add dynamic campaign generation
- [ ] Implement player progression system
- [ ] Improve AI behavior trees

### Phase 3 (Performance & Polish)
- [ ] Optimize save/load
- [ ] Add accessibility features
- [ ] Improve mobile experience

### Phase 4 (Expansion)
- [ ] Add narrative/system features
- [ ] Add new themes (cosmic horror)
- [ ] Create expansion content

---

## Notes

- All improvements should preserve the **single-process web app architecture**
- **LLM integration** should continue to use server-side calls with failover
- **3D rendering** remains decoupled canvas components
- **Combat mechanics** are carefully balanced around the arena show
- All changes should follow existing codebase conventions and conventions from `CLAUDE.md`
