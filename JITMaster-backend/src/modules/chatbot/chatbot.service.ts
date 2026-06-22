import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { StockTransaction, StockTransactionDocument } from '../stock/schemas/stock-transaction.schema';
import { PurchaseRequest, PurchaseRequestDocument } from '../purchase-requests/schemas/purchase-request.schema';
import { PurchaseRequestStatus } from '../../common/enums';

@Injectable()
export class ChatbotService {
  private readonly logger = new Logger(ChatbotService.name);

  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel(StockTransaction.name) private txModel: Model<StockTransactionDocument>,
    @InjectModel(PurchaseRequest.name) private prModel: Model<PurchaseRequestDocument>,
    private configService: ConfigService,
  ) {}

  async query(message: string, userRole: string): Promise<{ response: string; source: string }> {
    const lowerMsg = message.toLowerCase().trim();

    try {
      const ruleResponse = await this.tryRuleBasedResponse(lowerMsg);
      if (ruleResponse) return { response: ruleResponse, source: 'rule-based' };
    } catch (err) {
      this.logger.error('Rule-based response failed', err.message);
    }

    const aiApiKey = this.configService.get<string>('AI_API_KEY');

    if (aiApiKey) {
      try {
        const context = await this.buildContext(userRole);
        const response = await this.callExternalLLM('', aiApiKey, message, context);
        return { response, source: 'ai' };
      } catch (err) {
        this.logger.warn('Gemini API call failed, falling back', err.message);
      }
    }

    return {
      response: this.getGeneralHelp(userRole),
      source: 'fallback',
    };
  }

  private async tryRuleBasedResponse(msg: string): Promise<string | null> {
    if (msg.includes('low stock') || msg.includes('low inventory')) {
      const allProducts = await this.productModel.find({ isActive: true }).limit(100).select('name sku currentQuantity reorderLevel');
      const products = allProducts.filter((p) => p.currentQuantity > 0 && p.currentQuantity <= p.reorderLevel);

      if (products.length === 0) return 'All products are above their reorder levels. No low stock items found.';
      const list = products.map((p) => `- **${p.name}** (${p.sku}): ${p.currentQuantity} units (reorder at ${p.reorderLevel})`).join('\n');
      return `Found **${products.length}** low stock item(s):\n\n${list}\n\nConsider creating purchase requests for these items.`;
    }

    if (msg.includes('out of stock') || msg.includes('no stock')) {
      const products = await this.productModel.find({ isActive: true, currentQuantity: 0 }).limit(10).select('name sku');
      if (products.length === 0) return 'No products are currently out of stock.';
      const list = products.map((p) => `- **${p.name}** (${p.sku})`).join('\n');
      return `**${products.length}** product(s) are out of stock:\n\n${list}\n\nUrgent restocking is recommended.`;
    }

    if (msg.includes('total product') || msg.includes('how many product') || msg.includes('product count')) {
      const count = await this.productModel.countDocuments({ isActive: true });
      return `There are **${count}** active products in the inventory.`;
    }

    if (msg.includes('inventory value') || msg.includes('total value') || msg.includes('stock value')) {
      const [result] = await this.productModel.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: null, total: { $sum: { $multiply: ['$currentQuantity', '$unitPrice'] } }, qty: { $sum: '$currentQuantity' } } },
      ]);
      const val = result?.total || 0;
      const qty = result?.qty || 0;
      return `Total inventory value: **Rs ${val.toLocaleString()}** across **${qty}** units.`;
    }

    if (msg.includes('recent transaction') || msg.includes('latest transaction')) {
      const txs = await this.txModel.find().sort({ date: -1 }).limit(5)
        .populate('productId', 'name');
      if (txs.length === 0) return 'No transactions recorded yet.';
      const list = txs.map((t) => {
        const name = (t.productId as any)?.name || 'Unknown';
        return `- **${t.type === 'stock-in' ? 'IN' : 'OUT'}** ${name}: ${t.quantity} units (${t.referenceNumber})`;
      }).join('\n');
      return `Last 5 transactions:\n\n${list}`;
    }

    if (msg.includes('pending request') || msg.includes('purchase request')) {
      const count = await this.prModel.countDocuments({ status: PurchaseRequestStatus.PENDING });
      return `There are **${count}** pending purchase request(s) awaiting approval.`;
    }

    if (msg.includes('top product') || msg.includes('most stock') || msg.includes('highest quantity')) {
      const products = await this.productModel.find({ isActive: true }).sort({ currentQuantity: -1 }).limit(5).select('name sku currentQuantity');
      const list = products.map((p) => `- **${p.name}**: ${p.currentQuantity} units`).join('\n');
      return `Top 5 products by stock quantity:\n\n${list}`;
    }

    if (msg.includes('help') || msg.includes('what can you do') || msg.includes('hi') || msg.includes('hello')) {
      return this.getGeneralHelp('');
    }

    if (msg.includes('stock') || msg.includes('inventory') || msg.includes('product')) {
      const allProducts = await this.productModel.find({ isActive: true }).select('currentQuantity reorderLevel');
      const total = allProducts.length;
      const lowCount = allProducts.filter((p) => p.currentQuantity > 0 && p.currentQuantity <= p.reorderLevel).length;
      const outCount = allProducts.filter((p) => p.currentQuantity === 0).length;
      return `Here's a quick inventory overview:\n\n- **Total Products:** ${total}\n- **Low Stock:** ${lowCount} items\n- **Out of Stock:** ${outCount} items\n\nAsk me something more specific like "show out of stock products" or "what is the total inventory value?"`;
    }

    return null;
  }

  private async buildContext(userRole: string): Promise<string> {
    const [productCount, lowStock, outOfStock, pendingPR] = await Promise.all([
      this.productModel.countDocuments({ isActive: true }),
      this.productModel.countDocuments({ isActive: true, $expr: { $and: [{ $gt: ['$currentQuantity', 0] }, { $lte: ['$currentQuantity', '$reorderLevel'] }] } }),
      this.productModel.countDocuments({ isActive: true, currentQuantity: 0 }),
      this.prModel.countDocuments({ status: PurchaseRequestStatus.PENDING }),
    ]);

    return `Current inventory state: ${productCount} products, ${lowStock} low stock, ${outOfStock} out of stock, ${pendingPR} pending purchase requests. User role: ${userRole}.`;
  }

  private async callExternalLLM(_apiUrl: string, apiKey: string, message: string, context: string): Promise<string> {
    const systemPrompt = `You are JITMaster AI, an inventory management assistant. ${context} Answer concisely about inventory, stock, purchasing, and supply chain topics. Use markdown formatting. Keep responses under 200 words.`;

    const model = this.configService.get<string>('AI_MODEL') || 'gemini-2.0-flash-lite';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemPrompt}\n\nUser question: ${message}` }] }],
        generationConfig: { maxOutputTokens: 500, temperature: 0.7 },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || 'I could not generate a response.';
  }

  private getGeneralHelp(role: string): string {
    return `I'm **JITMaster AI**, your inventory management assistant. Try asking me:\n\n` +
      `- "What items are **low on stock**?"\n` +
      `- "Show me **out of stock** products"\n` +
      `- "What's the **total inventory value**?"\n` +
      `- "Show **recent transactions**"\n` +
      `- "How many **pending purchase requests**?"\n` +
      `- "What are the **top products** by quantity?"\n\n` +
      `I can answer questions about your inventory in real-time!`;
  }

  getSuggestions(role: string): string[] {
    const common = ['What items are low on stock?', 'Show out of stock products', 'What is the total inventory value?', 'Show recent transactions'];
    const byRole: Record<string, string[]> = {
      admin: [...common, 'How many pending purchase requests?', 'What are the top products?'],
      'stock-maintainer': [...common, 'How many products do we have?'],
      'purchasing-officer': ['How many pending purchase requests?', 'What items are low on stock?', 'Show out of stock products'],
      supplier: ['What items are low on stock?', 'What is the total inventory value?'],
    };
    return byRole[role] || common;
  }
}
