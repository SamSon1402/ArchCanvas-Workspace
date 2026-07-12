import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { Node, NodeStatus } from '@archcanvas/shared';

/**
 * Purely presentational: it renders a node and its validation ring, and emits
 * intent (pointer down, connect click, remove). All state and drag maths live in
 * the canvas — the node knows nothing about the store.
 */
@Component({
  selector: 'ac-node',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="node node--{{ status }}"
      [style.left.px]="node.position.x"
      [style.top.px]="node.position.y"
      (pointerdown)="pointerDown.emit($event)"
      (click)="select.emit($event)"
    >
      <span class="node__icon">{{ icon }}</span>
      <span class="node__label">{{ node.label }}</span>
      <span class="node__type">{{ node.kind }}</span>
      @if (status !== 'ok') {
        <span class="node__ring node__ring--{{ status }}">{{ status === 'bad' ? '!' : '△' }}</span>
      }
      <button class="node__remove" (click)="remove.emit($event)" aria-label="Remove">×</button>
    </div>
  `,
})
export class NodeComponent {
  @Input({ required: true }) node!: Node;
  @Input() status: NodeStatus = 'ok';

  @Output() pointerDown = new EventEmitter<PointerEvent>();
  @Output() select = new EventEmitter<MouseEvent>();
  @Output() remove = new EventEmitter<MouseEvent>();

  private static readonly ICONS: Record<string, string> = {
    internet: '🌍',
    loadBalancer: '⚖️',
    service: '⬡',
    database: '🗄️',
    bucket: '📦',
    cache: '⚡',
  };

  get icon(): string {
    return NodeComponent.ICONS[this.node.kind] ?? '⬡';
  }
}
