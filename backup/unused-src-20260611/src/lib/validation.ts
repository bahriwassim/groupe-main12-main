import { z } from 'zod'

/**
 * Order validation schema
 */
export const orderSchema = z.object({
  clientId: z.string().uuid('Invalid client ID'),
  orderDate: z.date(),
  deliveryDate: z.date().refine(
    date => date >= new Date(),
    'Delivery date must be in the future'
  ),
  deliveryTime: z.string().optional(),
  items: z.array(
    z.object({
      productId: z.string().uuid('Invalid product ID'),
      quantity: z.number().positive('Quantity must be positive').int('Quantity must be an integer'),
      unitPrice: z.number().positive('Price must be positive'),
    })
  ).min(1, 'At least one item is required'),
  total: z.number().positive('Total must be positive'),
  discount: z.number().min(0, 'Discount cannot be negative').default(0),
  advance: z.number().min(0, 'Advance cannot be negative').default(0),
  secondAdvance: z.number().min(0, 'Second advance cannot be negative').default(0),
  paymentType: z.enum(['virement', 'espece', 'cheque', 'carte']).optional(),
  needsInvoice: z.boolean().default(false),
  notes: z.string().max(1000, 'Notes too long (max 1000 characters)').optional(),
})

/**
 * Product validation schema
 */
export const productSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200, 'Name too long'),
  category: z.string().min(1, 'Category is required'),
  price: z.number().positive('Price must be positive'),
  unit: z.enum(['pièce', 'kg', 'carton', 'paquet', 'litre']),
  description: z.string().max(500, 'Description too long').optional(),
})

/**
 * Customer validation schema
 */
export const customerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200, 'Name too long'),
  taxId: z.string().optional(),
  contact: z.string().min(1, 'Contact is required').max(200, 'Contact too long'),
  phone: z.string().regex(/^\+?[0-9\s-]{8,}$/, 'Invalid phone number').optional(),
  address: z.string().max(500, 'Address too long').optional(),
})

/**
 * Generic validation helper
 */
export function validateData<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean
  data?: T
  errors?: z.ZodError
} {
  try {
    const validated = schema.parse(data)
    return { success: true, data: validated }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, errors: error }
    }
    throw error
  }
}
