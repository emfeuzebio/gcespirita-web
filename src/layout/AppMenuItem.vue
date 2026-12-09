<script setup>
import { useLayout } from '@/layout/composables/layout';
import { computed, watch } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const { layoutState, isDesktop } = useLayout();

const props = defineProps({
    item: {
        type: Object,
        default: () => ({})
    },
    root: {
        type: Boolean,
        default: true
    },
    parentPath: {
        type: String,
        default: null
    }
});

const fullPath = computed(() =>
    props.item.path ? (props.parentPath ? props.parentPath + props.item.path : props.item.path) : null
);

function possuiRotaAtiva(items, atual) {
    if (!Array.isArray(items) || !atual) return false;
    return items.some(
        (filho) => filho?.to === atual || possuiRotaAtiva(filho?.items, atual)
    );
}

const temFilhoAtivo = computed(() => possuiRotaAtiva(props.item.items, route.path));

const isActive = computed(() => {
    if (temFilhoAtivo.value) return true;

    if (props.item.path) {
        return (
            layoutState.activePath === fullPath.value ||
            layoutState.activePath?.startsWith(fullPath.value + '/')
        );
    }

    return layoutState.activePath === props.item.to;
});

watch(
    () => route.path,
    (novoPath) => {
        if (possuiRotaAtiva(props.item.items, novoPath) && fullPath.value) {
            layoutState.activePath = fullPath.value;
        } else if (!props.item.items && props.item.to === novoPath) {
            layoutState.activePath = novoPath;
        }
    },
    { immediate: true }
);

const itemClick = (event, item) => {
    if (item.disabled) {
        event.preventDefault();
        return;
    }

    if (item.command) {
        item.command({ originalEvent: event, item: item });
    }

    if (item.items) {
        if (isActive.value && !temFilhoAtivo.value) {
            layoutState.activePath = null;
        } else {
            layoutState.activePath = fullPath.value;
            layoutState.menuHoverActive = true;
        }
    } else {
        if (item.to) {
            layoutState.activePath = item.to;
        }
        layoutState.overlayMenuActive = false;
        layoutState.mobileMenuActive = false;
        layoutState.menuHoverActive = false;
    }
};

const onMouseEnter = () => {
    if (isDesktop() && props.root && props.item.items && layoutState.menuHoverActive) {
        layoutState.activePath = fullPath.value;
    }
};
</script>

<template>
    <li :class="{ 'layout-root-menuitem': root, 'active-menuitem': isActive }">
        <div v-if="root && item.visible !== false" class="layout-menuitem-root-text">{{ item.label }}</div>
        <a
            v-if="(!item.to || item.items) && item.visible !== false"
            :href="item.url"
            @click="itemClick($event, item)"
            :class="item.class"
            :target="item.target"
            tabindex="0"
            @mouseenter="onMouseEnter"
        >
            <i :class="item.icon" class="layout-menuitem-icon" />
            <span class="layout-menuitem-text">{{ item.label }}</span>
            <i class="pi pi-fw pi-angle-down layout-submenu-toggler" v-if="item.items" />
        </a>
        <router-link
            v-if="item.to && !item.items && item.visible !== false"
            @click="itemClick($event, item)"
            exactActiveClass="active-route"
            :class="item.class"
            tabindex="0"
            :to="item.to"
            @mouseenter="onMouseEnter"
        >
            <i :class="item.icon" class="layout-menuitem-icon" />
            <span class="layout-menuitem-text">{{ item.label }}</span>
            <i class="pi pi-fw pi-angle-down layout-submenu-toggler" v-if="item.items" />
        </router-link>
        <Transition v-if="item.items && item.visible !== false" name="layout-submenu">
            <ul v-show="root ? true : isActive" class="layout-submenu">
                <template
                    v-for="(child, idx) in item.items"
                    :key="child.separator ? `sep_${idx}` : child.label + '_' + (child.to || child.path)"
                >
                    <li v-if="child.separator" class="menu-separator"></li>
                    <app-menu-item
                        v-else
                        :item="child"
                        :root="false"
                        :parentPath="fullPath"
                    />
                </template>
            </ul>
        </Transition>
    </li>
</template>