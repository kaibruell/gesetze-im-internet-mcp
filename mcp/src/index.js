import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class GermanLawMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: 'german-law-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.toolsPath = path.join(__dirname, '../tools');
    this.lawsPath = '/app/laws';

    this.setupToolHandlers();
  }

  setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'download_law',
            description: 'Download a German law XML file from gesetze-im-internet.de',
            inputSchema: {
              type: 'object',
              properties: {
                law_name: {
                  type: 'string',
                  description: 'Name of the law to download (e.g., "estg", "ao_1977")',
                },
                force_update: {
                  type: 'boolean',
                  description: 'Force update even if file exists',
                  default: false,
                },
              },
              required: ['law_name'],
            },
          },
          {
            name: 'get_paragraph',
            description: 'Extract specific paragraph(s) from a German law',
            inputSchema: {
              type: 'object',
              properties: {
                paragraph: {
                  type: 'string',
                  description: 'Paragraph identifier (e.g., "§ 70")',
                },
                law_name: {
                  type: 'string',
                  description: 'Name of the law (e.g., "estg", "ao_1977")',
                },
                absatz: {
                  type: 'string',
                  description: 'Optional: specific subsection number or list [1,3,5]',
                },
              },
              required: ['paragraph', 'law_name'],
            },
          },
          {
            name: 'list_contents',
            description: 'List all paragraphs in a German law (table of contents)',
            inputSchema: {
              type: 'object',
              properties: {
                law_name: {
                  type: 'string',
                  description: 'Name of the law (e.g., "estg", "ao_1977")',
                },
              },
              required: ['law_name'],
            },
          },
        ],
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'download_law':
            return await this.downloadLaw(args.law_name, args.force_update);

          case 'get_paragraph':
            return await this.getParagraph(args.paragraph, args.law_name, args.absatz);

          case 'list_contents':
            return await this.listContents(args.law_name);

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  async downloadLaw(lawName, forceUpdate = false) {
    const cmd = forceUpdate
      ? `${this.toolsPath}/law-xml-downloader.sh --force-update ${lawName}`
      : `${this.toolsPath}/law-xml-downloader.sh ${lawName}`;

    const result = execSync(cmd, {
      cwd: '/app',
      encoding: 'utf8',
      timeout: 30000
    });

    return {
      content: [
        {
          type: 'text',
          text: `Successfully downloaded ${lawName}:\n${result}`,
        },
      ],
    };
  }

  async getParagraph(paragraph, lawName, absatz) {
    const cmd = absatz
      ? `${this.toolsPath}/get-para.sh "${paragraph}" ${lawName} "${absatz}"`
      : `${this.toolsPath}/get-para.sh "${paragraph}" ${lawName}`;

    const result = execSync(cmd, {
      cwd: '/app',
      encoding: 'utf8',
      timeout: 10000
    });

    return {
      content: [
        {
          type: 'text',
          text: result,
        },
      ],
    };
  }

  async listContents(lawName) {
    const cmd = `${this.toolsPath}/table-of-contents.sh ${lawName}`;

    const result = execSync(cmd, {
      cwd: '/app',
      encoding: 'utf8',
      timeout: 10000
    });

    return {
      content: [
        {
          type: 'text',
          text: result,
        },
      ],
    };
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('German Law MCP server running on stdio');
  }
}

const server = new GermanLawMCPServer();
server.run().catch(console.error);