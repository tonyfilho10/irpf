import { Response } from 'express'
import { AuthRequest } from '../../middlewares/auth'
import { prisma } from '../../prisma'

export async function getDre(req: AuthRequest, res: Response): Promise<void> {
  const clienteId = req.clientePrime!.id
  const mes = Number(req.query.mes)
  const ano = Number(req.query.ano)

  if (!mes || !ano || mes < 1 || mes > 12 || !Number.isInteger(mes) || !Number.isInteger(ano)) {
    res.status(400).json({ error: 'mes (1-12) e ano inteiros são obrigatórios' })
    return
  }

  const lancamentos = await prisma.lancamentoFinanceiro.findMany({
    where: { clienteId, mes, ano },
    select: { tipo: true, valor: true },
  })

  let receitaTotal = 0
  let totalCompras = 0
  let totalDespesas = 0

  for (const l of lancamentos) {
    const v = Number(l.valor)
    if (l.tipo === 'receita') receitaTotal += v
    else if (l.tipo === 'compra') totalCompras += v
    else if (l.tipo === 'despesa') totalDespesas += v
  }

  const lucroBruto = receitaTotal - totalCompras - totalDespesas
  const margem =
    receitaTotal > 0
      ? parseFloat(((lucroBruto / receitaTotal) * 100).toFixed(2))
      : 0

  res.json({ receitaTotal, totalCompras, totalDespesas, lucroBruto, margem })
}
