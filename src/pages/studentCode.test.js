import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { createServer } from 'vite'

test('profile and both digital passes expose the manual code separately from other identifiers', async (t) => {
    const server = await createServer({
        configFile: false,
        server: { middlewareMode: true, hmr: false, watch: null },
        optimizeDeps: { noDiscovery: true },
        oxc: { jsx: { runtime: 'automatic' } },
    })
    t.after(() => server.close())
    const { AuthContext } = await server.ssrLoadModule('/src/context/auth-context.js')
    const identity = { studentCode: 'OAUC-EXAMPLE', fullName: 'Example Student' }
    const user = { ...identity, name: identity.fullName, matric: 'CSC/2024/118' }
    const booking = { id: 'tutorial', title: 'Tutorial', status: 'active' }
    const qrCode = 'OAUC-EXAMPLE.example-signature'
    const props = { identity, qrCode, online: true, now: new Date(), booking, pass: booking }
    for (const page of ['Profile', 'LivePass', 'DesktopPass']) {
        await t.test(page, async () => {
            const { default: Page } = await server.ssrLoadModule('/src/pages/' + page + '.jsx')
            const html = renderToStaticMarkup(h(MemoryRouter, null,
                h(AuthContext.Provider, { value: { user } }, h(Page, props))))
            const codePanel = html.match(/<section class="student-code".*?<\/section>/s)?.[0]
            assert.ok(codePanel)
            assert.match(codePanel, />Student code</)
            assert.match(codePanel, />OAUC-EXAMPLE</)
            assert.match(codePanel, /Copy student code/)
            assert.match(codePanel, /manual attendance/)
            assert.ok(!html.includes(qrCode))
            assert.ok(!codePanel.includes(user.matric))
            if (page === 'Profile') assert.ok(html.includes(user.matric))
        })
    }
})
